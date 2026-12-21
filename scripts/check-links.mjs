// 담당자가 내용(src/content/)에 적은 외부 링크와 논문 DOI 링크가 아직 열리는지 확인합니다.
// GitHub Actions에서 일주일에 한 번 돕니다(.github/workflows/links.yml). 직접 실행: node scripts/check-links.mjs
//
// - 사이트를 빌드하지 않고 내용 파일을 바로 읽습니다. 담당자가 적은 링크만 보고, 빌드에 드는 시간도 아낍니다.
// - 논문 DOI는 https://doi.org/<DOI>가 출판사로 넘겨 주는지(등록된 DOI인지)만 봅니다.
//   출판사 사이트는 자동 접속을 자주 막아서(403), 끝까지 따라가면 멀쩡한 논문도 끊긴 것처럼 보이기 때문입니다.
// - 403(접근 막음)·429(너무 잦은 요청)는 사람이 브라우저로 열면 되는 경우가 많아 경고만 합니다.
// - 끊긴 링크(404 등, 응답 없음)가 하나라도 있으면 종료 코드 1로 끝나 Actions 실행이 실패로 보입니다.
// 테스트에서 불러오면 아래 함수만 가져가고 네트워크에 접속하지 않습니다.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import { doiUrl, isDoi } from '../src/lib/rules.mjs';
import { addSummary, annotate, cell } from './report.mjs';

const CONTENT = 'src/content';
const UA = 'BAPORLabWebsite/1.0 (+https://baporlab.github.io; link check)';
// 테스트에서는 짧은 값을 넣습니다.
const TIMEOUT_MS = Number(process.env.LINKS_TIMEOUT_MS ?? 20000);
const RETRY_MS = Number(process.env.LINKS_RETRY_MS ?? 2000);
const CONCURRENCY = Number(process.env.LINKS_CONCURRENCY ?? 6);
const TRIES = 3;

/** 검사하지 않는 주소: 우리 사이트 자신 (페이지 사이 링크는 빌드가 확인) */
const SKIP_HOSTS = /^baporlab\.github\.io$/i;

// ───────── 링크 모으기 ─────────

/**
 * 글에서 http(s) 주소를 모두 뽑습니다. 마크다운 [글](주소), <주소>, 맨 주소를 모두 알아보고,
 * 문장 끝의 마침표·쉼표나 짝이 맞지 않는 닫는 괄호는 주소에서 뺍니다.
 * @param {unknown} text
 * @returns {string[]}
 */
export function extractUrls(text) {
  const out = [];
  for (const m of String(text ?? '').matchAll(/https?:\/\/[^\s<>"'`]+/gi)) {
    let url = m[0];
    for (;;) {
      const last = url.at(-1);
      if ('.,;:!?*_'.includes(last)) url = url.slice(0, -1);
      else if (last === ')' && count(url, '(') < count(url, ')')) url = url.slice(0, -1);
      else if (last === ']' && count(url, '[') < count(url, ']')) url = url.slice(0, -1);
      else break;
    }
    if (isHttpUrl(url)) out.push(url);
  }
  return out;
}
const count = (s, ch) => s.split(ch).length - 1;

/** 검사할 만한 주소인지 (http·https, 우리 사이트 아님) */
export function isHttpUrl(url) {
  try {
    const u = new URL(url);
    return (u.protocol === 'http:' || u.protocol === 'https:') && !SKIP_HOSTS.test(u.hostname);
  } catch {
    return false;
  }
}

/** 값 안의 글자를 모두 꺼냅니다 (목록·하위 칸 포함). */
function* strings(value) {
  if (typeof value === 'string') yield value;
  else if (Array.isArray(value)) for (const v of value) yield* strings(v);
  else if (value && typeof value === 'object') for (const v of Object.values(value)) yield* strings(v);
}

/**
 * 내용 파일들에서 검사할 링크를 모읍니다. 같은 주소는 한 번만 검사하고, 어느 파일에 있었는지는 모두 기억합니다.
 * - 논문의 doi 칸 → https://doi.org/<DOI> (doi: true로 표시해 출판사까지 따라가지 않음)
 * - 그 밖의 모든 칸과 본문에 적힌 http(s) 주소
 * - 공개하지 않은 글(published: false)은 사이트에 나오지 않으므로 뺍니다.
 * @param {{ file: string, data: Record<string, unknown>, body?: string }[]} entries
 * @returns {{ url: string, doi: boolean, files: string[] }[]}
 */
export function collectLinks(entries) {
  /** @type {Map<string, { url: string, doi: boolean, files: string[] }>} */
  const links = new Map();
  const add = (url, file, doi = false) => {
    const link = links.get(url) ?? { url, doi, files: [] };
    link.doi ||= doi;
    if (!link.files.includes(file)) link.files.push(file);
    links.set(url, link);
  };
  for (const { file, data, body } of entries) {
    if (data?.published === false) continue;
    const { doi, ...rest } = data ?? {};
    if (doi !== undefined && isDoi(doi)) add(doiUrl(doi), file, true);
    else if (doi !== undefined) rest.doi = doi; // DOI 모양이 아니면 그 안의 주소만 봅니다(모양 검사는 check-content가 함).
    for (const s of [...strings(rest), body ?? '']) for (const url of extractUrls(s)) add(url, file);
  }
  return [...links.values()];
}

/** src/content 아래 .yml·.md 파일을 모두 읽어 [{ file, data, body }]로 돌려줍니다. */
export function readEntries(root = process.cwd()) {
  const dir = path.join(root, CONTENT);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true })
    .map(String)
    .filter((f) => /\.(ya?ml|md)$/.test(f))
    .sort()
    .map((f) => {
      const file = path.posix.join(CONTENT, f.split(path.sep).join('/'));
      const raw = fs.readFileSync(path.join(dir, f), 'utf8');
      try {
        if (!f.endsWith('.md')) return { file, data: parse(raw) ?? {}, body: '' };
        const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
        return { file, data: (m ? parse(m[1]) : {}) ?? {}, body: m ? m[2] : raw };
      } catch {
        // 틀린 YAML은 check-content가 알립니다. 여기서는 본문 글자에서 주소만 찾습니다.
        return { file, data: {}, body: raw };
      }
    });
}

// ───────── 링크 확인 ─────────

/**
 * 응답 상태를 판정합니다.
 * - ok: 2xx, 3xx(따라가지 않은 넘겨주기 포함)
 * - warn: 401·403(접근 막음), 429(너무 잦은 요청). 브라우저로는 열리는 경우가 많음
 * - broken: 그 밖(404, 410, 5xx 등)
 * @param {number} status
 * @returns {'ok' | 'warn' | 'broken'}
 */
export function classify(status) {
  if (status >= 200 && status < 400) return 'ok';
  if (status === 401 || status === 403 || status === 429) return 'warn';
  return 'broken';
}

/** 다시 물어볼 만한 결과인지: 응답 없음·시간 초과, 5xx, 429, 408 */
export const shouldRetry = (/** @type {{ status?: number }} */ r) =>
  r.status === undefined || r.status >= 500 || r.status === 429 || r.status === 408;

/** HEAD를 제대로 받지 않는 서버가 있어 이 상태면 GET으로 한 번 더 물어봅니다. */
const HEAD_UNTRUSTED = new Set([400, 403, 404, 405, 406, 501]);

/**
 * 주소 하나를 확인합니다. fetch를 바꿔 넣을 수 있어 테스트는 네트워크 없이 돕니다.
 * @param {{ url: string, doi?: boolean }} link
 * @param {{ fetch?: typeof fetch, tries?: number, timeoutMs?: number, retryMs?: number, sleep?: (ms: number) => Promise<void> }} [opts]
 * @returns {Promise<{ url: string, level: 'ok' | 'warn' | 'broken', status?: number, reason: string, tries: number }>}
 */
export async function checkLink(link, opts = {}) {
  const { fetch: get = fetch, tries = TRIES, timeoutMs = TIMEOUT_MS, retryMs = RETRY_MS, sleep = wait } = opts;
  // DOI는 doi.org가 넘겨 주는지만 봅니다(넘겨주기를 따라가지 않음).
  const redirect = link.doi ? 'manual' : 'follow';
  const ask = async (method) => {
    const res = await get(link.url, { method, redirect, headers: { 'User-Agent': UA, Accept: '*/*' }, signal: AbortSignal.timeout(timeoutMs) });
    await res.body?.cancel?.().catch(() => {});
    return res.status;
  };
  /** @type {{ status?: number, reason: string }} */
  let last = { reason: '' };
  let attempt = 0;
  while (attempt < tries) {
    if (attempt) await sleep(retryMs * attempt);
    attempt++;
    try {
      let status = await ask('HEAD');
      if (HEAD_UNTRUSTED.has(status)) status = await ask('GET');
      last = { status, reason: `HTTP ${status}` };
    } catch (e) {
      last = { status: undefined, reason: e?.name === 'TimeoutError' ? `${timeoutMs / 1000}초 안에 응답 없음` : `접속 실패 (${e?.cause?.code ?? e?.message ?? e})` };
    }
    if (!shouldRetry(last)) break;
  }
  const level = last.status === undefined ? 'broken' : classify(last.status);
  return { url: link.url, level, status: last.status, reason: last.reason, tries: attempt };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * 한 번에 limit개까지만 동시에 돌리며 items를 모두 처리합니다. 결과 순서는 items 순서와 같습니다.
 * @template T, R
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T, index: number) => Promise<R>} fn
 * @returns {Promise<R[]>}
 */
export async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return results;
}

// ───────── 결과 알리기 ─────────

/**
 * 결과를 세고, 끊긴 링크·경고 목록과 종료 코드를 돌려줍니다.
 * @param {{ url: string, doi?: boolean, files: string[] }[]} links
 * @param {{ url: string, level: string, reason: string }[]} results  links와 같은 순서
 */
export function summarize(links, results) {
  const rows = results.map((r, i) => ({ ...r, doi: !!links[i].doi, files: links[i].files }));
  const broken = rows.filter((r) => r.level === 'broken');
  const warned = rows.filter((r) => r.level === 'warn');
  const ok = rows.length - broken.length - warned.length;
  const line = `외부 링크 ${rows.length}개 검사 (DOI ${rows.filter((r) => r.doi).length}개 포함): 정상 ${ok}, 경고 ${warned.length}, 끊김 ${broken.length}`;
  return { line, ok, broken, warned, exitCode: broken.length ? 1 : 0 };
}

const HOW_TO_FIX = {
  broken: '주소가 바뀌었으면 관리 화면에서 새 주소로 고치고, 없어진 글이면 링크를 지워 주세요. DOI라면 숫자가 정확한지 확인해 주세요.',
  warn: '사이트가 자동 접속을 막은 것일 수 있습니다. 브라우저로 열어 보고 열리면 그대로 두어도 됩니다.',
};

function report({ line, broken, warned }) {
  console.log(line);
  for (const [level, list, mark] of /** @type {const} */ ([['broken', broken, '✖'], ['warn', warned, '⚠']])) {
    if (!list.length) continue;
    console.log(`\n${level === 'broken' ? '끊긴 링크' : '경고 (확인 필요)'}:`);
    for (const r of list) {
      console.log(`${mark} ${r.url} — ${r.reason} — ${r.files.join(', ')}`);
      annotate(level === 'broken' ? 'error' : 'warning', level === 'broken' ? '끊긴 링크' : '링크 확인 필요', `${r.url} (${r.reason}). ${HOW_TO_FIX[level]}`, r.files[0]);
    }
  }
  const table = (list) => ['| 주소 | 결과 | 파일 |', '|---|---|---|', ...list.map((r) => `| ${cell(r.url)} | ${cell(r.reason)} | ${cell(r.files.join(', '))} |`)];
  addSummary(
    [
      '### 외부 링크·DOI 검사',
      '',
      line,
      ...(broken.length ? ['', '#### 끊긴 링크', '', HOW_TO_FIX.broken, '', ...table(broken)] : []),
      ...(warned.length ? ['', '#### 경고 (확인 필요)', '', HOW_TO_FIX.warn, '', ...table(warned)] : []),
    ].join('\n'),
  );
}

async function main() {
  const links = collectLinks(readEntries());
  const results = await mapLimit(links, CONCURRENCY, (link) => checkLink(link));
  const summary = summarize(links, results);
  report(summary);
  process.exitCode = summary.exitCode;
}

// 링크(symlink)를 거친 경로로 실행해도 알아보도록 실제 경로로 비교합니다.
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main();
