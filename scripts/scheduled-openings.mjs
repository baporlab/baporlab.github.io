// 예약 게시 확인: GitHub Actions 예약 실행(.github/workflows/deploy.yml의 schedule)이 매시간 먼저 돌리는 스크립트입니다.
//
// 게시 시작일이 지난 공고가 실제 사이트에 아직 없으면 "다시 빌드해야 함"(build=true)을 알립니다.
// 사이트는 빌드할 때의 공고만 담으므로, 예약한 공고는 시작일 뒤에 한 번 더 빌드해야 보입니다.
//   - 실제 사이트에 있는지는 sitemap.xml에 /vacancies/<파일 이름>/ 이 있는지로 봅니다.
//   - sitemap을 읽지 못하면 놓치지 않도록 다시 빌드합니다.
//   - 할 일이 없으면 빌드·배포를 건너뛰므로 매시간 돌아도 1분이 안 걸립니다.
// 설치(npm ci) 없이 돌도록 node 기본 기능과 src/lib/rules.mjs만 씁니다.
//
// 내 컴퓨터에서 보기: node scripts/scheduled-openings.mjs  (결과만 보이고 아무것도 바꾸지 않습니다)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDevContent } from '../src/lib/dev-content.mjs';
import { isScheduled, parsePublishAt } from '../src/lib/rules.mjs';

export const SITEMAP_URL = 'https://baporlab.github.io/sitemap.xml';
const DIR = 'src/content/openings';

/** 머리말에서 맨 위 칸 하나의 값(따옴표 벗김). 관리 화면이 저장하는 단순한 모양만 읽습니다. */
function frontValue(text, key) {
  const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const line = front.split(/\r?\n/).find((l) => l.startsWith(`${key}:`));
  if (line === undefined) return undefined;
  const v = line.slice(key.length + 1).replace(/\s+#.*$/, '').trim();
  return v.replace(/^(['"])(.*)\1$/, '$2');
}

/**
 * 공고 파일들 → 게시 시작일이 있는 공개 공고 { id, publishAt, due(지금 보여야 함) }
 * @param {Record<string, string>} files 파일 이름 → 내용
 * @param {Date} now
 */
export function scheduledOpenings(files, now) {
  const out = [];
  for (const [file, text] of Object.entries(files)) {
    if (!file.endsWith('.md') || isDevContent(file)) continue;
    if (frontValue(text, 'published') === 'false') continue;
    const publishAt = parsePublishAt(frontValue(text, 'publish_at'));
    if (!(publishAt instanceof Date)) continue;
    out.push({ id: file.replace(/\.md$/, ''), publishAt, due: !isScheduled(publishAt, now) });
  }
  return out.sort((a, b) => a.publishAt.getTime() - b.publishAt.getTime());
}

/**
 * 다시 빌드해야 하나: 시작일이 지난 공고 중 실제 사이트(sitemap)에 없는 것이 있으면 true. sitemap이 없으면(null) true.
 * @param {ReturnType<typeof scheduledOpenings>} items
 * @param {string | null} sitemap
 */
export function needsBuild(items, sitemap) {
  const due = items.filter((o) => o.due);
  if (!due.length) return { build: false, missing: [] };
  if (sitemap == null) return { build: true, missing: due.map((o) => o.id) };
  const missing = due.filter((o) => !sitemap.includes(`/vacancies/${o.id}/`)).map((o) => o.id);
  return { build: missing.length > 0, missing };
}

async function main() {
  const now = new Date();
  const files = fs.existsSync(DIR) ? Object.fromEntries(fs.readdirSync(DIR).map((f) => [f, fs.readFileSync(path.join(DIR, f), 'utf8')])) : {};
  const items = scheduledOpenings(files, now);
  let sitemap = null;
  if (items.some((o) => o.due)) {
    try {
      const r = await fetch(`${process.env.SITEMAP_URL || SITEMAP_URL}?t=${now.getTime()}`, { signal: AbortSignal.timeout(20000) });
      if (r.ok) sitemap = await r.text();
      else console.log(`sitemap을 읽지 못했습니다(HTTP ${r.status}). 놓치지 않도록 다시 빌드합니다.`);
    } catch (e) {
      console.log(`sitemap을 읽지 못했습니다(${e.message}). 놓치지 않도록 다시 빌드합니다.`);
    }
  }
  const { build, missing } = needsBuild(items, sitemap);
  const kst = (d) => d.toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).slice(0, 16);
  for (const o of items) console.log(`${o.due ? (missing.includes(o.id) ? '게시할 차례' : '게시됨') : '예약'}  ${kst(o.publishAt)}  ${o.id}`);
  console.log(build ? `→ 다시 빌드합니다: ${missing.join(', ')}` : '→ 새로 게시할 공고가 없어 빌드하지 않습니다.');
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `build=${build}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
