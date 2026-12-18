// DOI만 입력된 논문 파일에 Crossref 정보(제목, 저자, 저널, 날짜)를 자동으로 채웁니다.
// 이미 입력된 값은 덮어쓰지 않습니다.
// 직접 실행할 때만 파일을 고칩니다. 테스트에서 불러오면 아래 함수만 가져갑니다.
//
// 정보를 가져오지 못해도 배포는 멈추지 않습니다(논문 하나 때문에 다른 내용까지 막히지 않게).
// 대신 어떤 논문이 왜 빠졌는지 끝에 모아서 알리고, GitHub Actions에서는 실행 화면의 알림과 요약에 남깁니다.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse, stringify } from 'yaml';
import { AUTOFILL_FIELDS, PUBLICATION_FIELDS, normalizeDoi } from '../src/lib/rules.mjs';
import { addSummary, annotate, cell } from './report.mjs';

const DIR = 'src/content/publications';
const UA = 'BAPORLabWebsite/1.0 (+https://baporlab.github.io)';
// 테스트에서는 가짜 Crossref 주소와 짧은 대기 시간을 넣습니다.
const API = process.env.CROSSREF_API ?? 'https://api.crossref.org/works/';
const RETRY_MS = Number(process.env.CROSSREF_RETRY_MS ?? 1500);
// 한 번 물을 때 기다리는 최대 시간. Crossref가 응답하지 않아도 배포가 오래 멈추지 않게 합니다.
const TIMEOUT_MS = Number(process.env.CROSSREF_TIMEOUT_MS ?? 15000);
const TRIES = 3;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decodeEntities = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
    e[0] === '#'
      ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
      : (ENTITIES[e.toLowerCase()] ?? m),
  );

export const clean = (s) => decodeEntities(String(s ?? '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

// 가장 이른 날짜를 쓰되, 연도만 있는 날짜보다 월·일까지 있는 날짜를 우선합니다.
export const pickDate = (m) => {
  const all = ['published-online', 'published-print', 'published', 'issued']
    .map((k) => m[k]?.['date-parts']?.[0])
    .filter((p) => p?.[0]);
  const best = Math.max(0, ...all.map((p) => p.length));
  const [y, mo = 1, d = 1] =
    all.filter((p) => p.length === best).sort((a, b) => a[0] - b[0] || (a[1] ?? 1) - (b[1] ?? 1) || (a[2] ?? 1) - (b[2] ?? 1))[0] ?? [];
  return y ? `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` : undefined;
};

/** Crossref에 없는 DOI. 다시 시도해도 소용없습니다. */
export class DoiNotFound extends Error {}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 잠깐의 통신 문제는 몇 번 다시 시도합니다. Crossref에 없는 DOI(404)는 바로 그만둡니다. */
async function lookup(doi) {
  let last;
  for (let attempt = 0; attempt < TRIES; attempt++) {
    if (attempt) await sleep(RETRY_MS * attempt);
    try {
      // 시간 제한은 응답 본문을 다 받을 때까지 걸립니다.
      const res = await fetch(`${API}${encodeURIComponent(doi)}`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (res.status === 404) throw new DoiNotFound('Crossref에 없는 DOI');
      if (!res.ok) throw new Error(`Crossref ${res.status}`);
      const m = (await res.json()).message;
      return {
        title: clean(m.title?.[0]),
        authors: (m.author ?? []).map((a) => clean([a.given, a.family].filter(Boolean).join(' ') || a.name)).filter(Boolean),
        journal: clean(m['container-title']?.[0] || m.publisher),
        date: pickDate(m),
      };
    } catch (e) {
      if (e instanceof DoiNotFound) throw e;
      last = e?.name === 'TimeoutError' ? new Error(`Crossref가 ${TIMEOUT_MS / 1000}초 안에 응답하지 않음`) : e;
    }
  }
  throw last;
}

export const isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0);

/** 정해진 칸을 정해진 순서로 놓고, 그 밖의 칸은 뒤에 그대로 둡니다. */
export const orderFields = (data) =>
  Object.fromEntries([
    ...PUBLICATION_FIELDS.filter((k) => data[k] !== undefined).map((k) => [k, data[k]]),
    ...Object.entries(data).filter(([k]) => !PUBLICATION_FIELDS.includes(k)),
  ]);

const HOW_TO_FIX = '맞는 DOI인데도 계속 이러면 관리 화면에서 제목·저자·저널·게재일을 직접 입력하면 됩니다.';

async function main() {
  let changed = 0;
  const problems = []; // { file, doi, reason }
  for (const f of fs.readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f))) {
    const file = path.join(DIR, f);
    const data = parse(fs.readFileSync(file, 'utf8')) ?? {};
    const doi = normalizeDoi(data.doi);
    const needs = AUTOFILL_FIELDS.filter((k) => isEmpty(data[k]));
    if (doi === data.doi && needs.length === 0) continue;

    data.doi = doi;
    if (needs.length) {
      try {
        const meta = await lookup(doi);
        for (const k of needs) if (!isEmpty(meta[k])) data[k] = meta[k];
        console.log(`✔ ${f}: ${needs.join(', ')} 자동 입력`);
        if (isEmpty(data.title)) problems.push({ file, doi, reason: 'Crossref에 제목이 등록되어 있지 않습니다. 관리 화면에서 제목을 직접 입력해 주세요.' });
      } catch (e) {
        problems.push({
          file,
          doi,
          reason:
            e instanceof DoiNotFound
              ? `Crossref에서 찾지 못한 DOI입니다. DOI가 정확한지 확인해 주세요. ${HOW_TO_FIX}`
              : `지금은 정보를 가져오지 못했습니다 (${e.message}). 다음에 저장할 때 다시 시도합니다. ${HOW_TO_FIX}`,
        });
      }
    }
    fs.writeFileSync(file, stringify(orderFields(data), { lineWidth: 0 }));
    changed++;
  }

  console.log(`DOI 자동 입력: ${changed}개 파일 갱신${problems.length ? `, ${problems.length}개 실패` : ''}`);
  if (problems.length) {
    console.warn('\n아래 논문은 정보를 채우지 못했습니다. 제목이 없는 논문은 Publications 페이지에 나오지 않습니다:');
    for (const p of problems) {
      console.warn(`⚠ ${p.file} (DOI ${p.doi}): ${p.reason}`);
      annotate('warning', '논문 정보 자동 입력 실패', `DOI ${p.doi}: ${p.reason}`, p.file);
    }
    addSummary(
      [
        '### 논문 정보를 채우지 못했습니다',
        '',
        '제목이 없는 논문은 Publications 페이지에 나오지 않습니다. 사이트의 다른 내용은 정상으로 갱신됩니다.',
        '',
        '| 파일 | DOI | 이유 |',
        '|---|---|---|',
        ...problems.map((p) => `| ${cell(p.file)} | ${cell(p.doi)} | ${cell(p.reason)} |`),
      ].join('\n'),
    );
  }
}

// 링크(symlink)를 거친 경로로 실행해도 알아보도록 실제 경로로 비교합니다.
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main();
