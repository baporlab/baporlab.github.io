// 기능: 외부 링크·DOI 정기 검사 (scripts/check-links.mjs, .github/workflows/links.yml)
// 네트워크에 접속하지 않습니다. 주소 확인은 가짜 fetch로, 스크립트 실행은 임시 폴더의 가짜 내용으로 시험합니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { checkLink, classify, collectLinks, extractUrls, isHttpUrl, mapLimit, readEntries, shouldRetry, summarize } from '../scripts/check-links.mjs';
import { ROOT, makeSite, removeSite, runNodeAsync } from './helpers.mjs';

const SCRIPT = path.join(ROOT, 'scripts/check-links.mjs');

test('링크 뽑기: 맨 주소·마크다운·<주소>를 알아보고, 문장 부호와 짝 없는 괄호는 뺀다', () => {
  const text = [
    '자세한 내용은 https://news.amc.seoul.kr/news/con/detail.do?cntId=9945 를 보세요.',
    '[기사](https://www.example.com/a_(b)) 그리고 <https://example.org/x>.',
    '(출처: https://example.net/page), 끝.',
    '**https://example.com/bold**',
    'mailto:me@example.com, ftp://example.com/file, http://',
  ].join('\n');
  assert.deepEqual(extractUrls(text), [
    'https://news.amc.seoul.kr/news/con/detail.do?cntId=9945',
    'https://www.example.com/a_(b)',
    'https://example.org/x',
    'https://example.net/page',
    'https://example.com/bold',
  ]);
  assert.deepEqual(extractUrls(undefined), []);
});

test('링크 뽑기: 우리 사이트 주소는 검사하지 않는다', () => {
  assert.equal(isHttpUrl('https://baporlab.github.io/team/'), false);
  assert.equal(isHttpUrl('https://BAPORLAB.github.io/'), false);
  assert.equal(isHttpUrl('https://doi.org/10.1/x'), true);
  assert.equal(isHttpUrl('not a url'), false);
});

test('링크 모으기: DOI는 doi.org 주소로, 같은 주소는 한 번만, 파일은 모두 기억하고, 비공개 글은 뺀다', () => {
  const links = collectLinks([
    { file: 'publications/a.yml', data: { doi: 'https://doi.org/10.1000/ABC', title: '제목' } },
    { file: 'publications/b.yml', data: { doi: 'doi: 10.1000/ABC' } },
    { file: 'publications/c.yml', data: { doi: '잘못된 값 https://example.com/doi' } },
    { file: 'news/n.md', data: { title: '소식', link: 'https://example.com/n' }, body: '본문 https://example.com/n 과 https://example.com/m' },
    { file: 'settings/home.yml', data: { slides: [{ image: '/images/a.png' }], intro: '[홈](https://example.org/)' } },
    { file: 'openings/hidden.md', data: { published: false, apply: 'https://example.com/hidden' }, body: '' },
  ]);
  assert.deepEqual(links, [
    { url: 'https://doi.org/10.1000/ABC', doi: true, files: ['publications/a.yml', 'publications/b.yml'] },
    { url: 'https://example.com/doi', doi: false, files: ['publications/c.yml'] },
    { url: 'https://example.com/n', doi: false, files: ['news/n.md'] },
    { url: 'https://example.com/m', doi: false, files: ['news/n.md'] },
    { url: 'https://example.org/', doi: false, files: ['settings/home.yml'] },
  ]);
});

test('판정: 2xx·3xx는 정상, 401·403·429는 경고, 그 밖은 끊김', () => {
  for (const s of [200, 204, 301, 302, 308]) assert.equal(classify(s), 'ok', String(s));
  for (const s of [401, 403, 429]) assert.equal(classify(s), 'warn', String(s));
  for (const s of [400, 404, 410, 500, 503]) assert.equal(classify(s), 'broken', String(s));
  assert.equal(shouldRetry({ status: undefined }), true);
  assert.equal(shouldRetry({ status: 503 }), true);
  assert.equal(shouldRetry({ status: 429 }), true);
  assert.equal(shouldRetry({ status: 404 }), false);
  assert.equal(shouldRetry({ status: 403 }), false);
});

/** 정해 둔 응답을 차례로 돌려주는 가짜 fetch. 받은 요청은 calls에 남습니다. */
function fakeFetch(answers) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, method: init.method, redirect: init.redirect });
    const a = answers.shift();
    if (a instanceof Error) throw a;
    return { status: a, body: null };
  };
  return Object.assign(fn, { calls });
}
const fast = { retryMs: 0, sleep: async () => {} };

test('확인: 정상 응답은 HEAD 한 번으로 끝나고, DOI는 doi.org의 넘겨주기를 따라가지 않는다', async () => {
  const f = fakeFetch([302]);
  const r = await checkLink({ url: 'https://doi.org/10.1/x', doi: true }, { fetch: f, ...fast });
  assert.equal(r.level, 'ok');
  assert.deepEqual(f.calls, [{ url: 'https://doi.org/10.1/x', method: 'HEAD', redirect: 'manual' }]);
  const g = fakeFetch([200]);
  await checkLink({ url: 'https://example.com/' }, { fetch: g, ...fast });
  assert.equal(g.calls[0].redirect, 'follow');
});

test('확인: HEAD를 받지 않는 서버(405 등)는 GET으로 다시 묻는다', async () => {
  const f = fakeFetch([405, 200]);
  const r = await checkLink({ url: 'https://example.com/' }, { fetch: f, ...fast });
  assert.equal(r.level, 'ok');
  assert.deepEqual(f.calls.map((c) => c.method), ['HEAD', 'GET']);
});

test('확인: 응답 없음·5xx는 다시 시도하고, 끝내 안 되면 끊김으로 본다', async () => {
  const f = fakeFetch([new TypeError('fetch failed'), 503, 200]);
  const r = await checkLink({ url: 'https://example.com/' }, { fetch: f, ...fast });
  assert.equal(r.level, 'ok');
  assert.equal(r.tries, 3);

  const g = fakeFetch([503, 503, 503]);
  const s = await checkLink({ url: 'https://example.com/' }, { fetch: g, tries: 3, ...fast });
  assert.deepEqual([s.level, s.status, s.tries], ['broken', 503, 3]);

  const timeout = Object.assign(new Error('timeout'), { name: 'TimeoutError' });
  const h = fakeFetch([timeout, timeout]);
  const t = await checkLink({ url: 'https://example.com/' }, { fetch: h, tries: 2, timeoutMs: 5000, ...fast });
  assert.equal(t.level, 'broken');
  assert.match(t.reason, /5초 안에 응답 없음/);
});

test('확인: 404는 다시 시도하지 않고 끊김, 403·429는 경고', async () => {
  const f = fakeFetch([404, 404]);
  const r = await checkLink({ url: 'https://example.com/gone' }, { fetch: f, ...fast });
  assert.deepEqual([r.level, r.tries, f.calls.length], ['broken', 1, 2]); // HEAD 404 → GET 404, 다시 시도 안 함

  const g = fakeFetch([403, 403]);
  assert.equal((await checkLink({ url: 'https://example.com/' }, { fetch: g, ...fast })).level, 'warn');

  const h = fakeFetch([429, 429, 429]);
  const s = await checkLink({ url: 'https://example.com/' }, { fetch: h, tries: 3, ...fast });
  assert.deepEqual([s.level, s.tries], ['warn', 3]);
});

test('동시성 제한: 한 번에 limit개까지만 돌리고 결과 순서는 그대로', async () => {
  let running = 0;
  let peak = 0;
  const out = await mapLimit([5, 1, 4, 2, 3, 0, 6], 3, async (n, i) => {
    running++;
    peak = Math.max(peak, running);
    await new Promise((r) => setTimeout(r, n));
    running--;
    return i * 10;
  });
  assert.equal(peak, 3);
  assert.deepEqual(out, [0, 10, 20, 30, 40, 50, 60]);
  assert.deepEqual(await mapLimit([], 4, async () => 1), []);
});

test('요약: 끊긴 링크가 있으면 종료 코드 1, 경고만 있으면 0', () => {
  const links = [
    { url: 'https://doi.org/10.1/a', doi: true, files: ['p.yml'] },
    { url: 'https://a.example/', files: ['n.md'] },
    { url: 'https://b.example/', files: ['n.md'] },
  ];
  const s = summarize(links, [
    { url: links[0].url, level: 'ok', reason: 'HTTP 302' },
    { url: links[1].url, level: 'warn', reason: 'HTTP 403' },
    { url: links[2].url, level: 'broken', reason: 'HTTP 404' },
  ]);
  assert.equal(s.line, '외부 링크 3개 검사 (DOI 1개 포함): 정상 1, 경고 1, 끊김 1');
  assert.equal(s.exitCode, 1);
  assert.deepEqual(s.broken.map((r) => r.files), [['n.md']]);
  assert.equal(summarize(links.slice(0, 2), [{ level: 'ok' }, { level: 'warn' }]).exitCode, 0);
});

test('내용 읽기: 하위 폴더의 .yml·.md를 모두 읽고, 틀린 YAML도 본문에서 주소를 찾는다', () => {
  const dir = makeSite({
    'src/content/news/a.md': '---\ntitle: 가\nlink: https://example.com/a\n---\n본문 https://example.com/b\n',
    'src/content/publications/p.yml': 'doi: 10.1000/xyz\n',
    'src/content/news/broken.md': '---\ntitle: [틀림\n---\nhttps://example.com/c\n',
    'src/content/research/img.png': 'x',
  });
  try {
    const entries = readEntries(dir);
    assert.deepEqual(entries.map((e) => e.file), ['src/content/news/a.md', 'src/content/news/broken.md', 'src/content/publications/p.yml']);
    assert.deepEqual(collectLinks(entries).map((l) => l.url), ['https://example.com/a', 'https://example.com/b', 'https://example.com/c', 'https://doi.org/10.1000/xyz']);
  } finally {
    removeSite(dir);
  }
});

test('스크립트: 링크가 없으면 성공, 끊긴 링크가 있으면 종료 코드 1로 파일과 함께 알린다 (로컬 가짜 서버)', async () => {
  const server = http.createServer((req, res) => {
    res.statusCode = req.url === '/ok' ? 200 : 404;
    res.end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const empty = makeSite({ 'src/content/news/a.md': '---\ntitle: 가\n---\n' });
  const site = makeSite({ 'src/content/news/a.md': `---\ntitle: 가\nlink: ${base}/ok\n---\n[없음](${base}/gone)\n` });
  try {
    const env = { LINKS_RETRY_MS: '0', LINKS_TIMEOUT_MS: '3000' };
    const a = await runNodeAsync([SCRIPT], empty, env);
    assert.equal(a.code, 0, a.err);
    assert.match(a.out, /외부 링크 0개 검사/);
    const b = await runNodeAsync([SCRIPT], site, env);
    assert.equal(b.code, 1, b.out + b.err);
    assert.match(b.out, /정상 1, 경고 0, 끊김 1/);
    assert.match(b.out, new RegExp(`${base}/gone — HTTP 404 — src/content/news/a\\.md`));
  } finally {
    server.close();
    removeSite(empty);
    removeSite(site);
  }
});

test('워크플로: 주 1회와 수동 실행만, 읽기 권한만, 시간 제한, 실패를 숨기지 않는다', () => {
  const wf = parse(fs.readFileSync(path.join(ROOT, '.github/workflows/links.yml'), 'utf8'));
  assert.deepEqual(Object.keys(wf.on).sort(), ['schedule', 'workflow_dispatch'], '푸시·PR로는 돌지 않습니다(배포와 관계없음)');
  assert.equal(wf.on.schedule.length, 1);
  const [min, hour, dom, mon, dow] = wf.on.schedule[0].cron.split(/\s+/);
  assert.ok(/^\d+$/.test(min) && /^\d+$/.test(hour) && dom === '*' && mon === '*' && /^\d$/.test(dow), '일주일에 한 번이어야 합니다');
  assert.deepEqual(wf.permissions, { contents: 'read' });
  for (const [name, job] of Object.entries(wf.jobs)) {
    assert.ok(job.permissions === undefined || JSON.stringify(job.permissions) === '{"contents":"read"}', `${name}: 읽기 말고 다른 권한이 있습니다`);
    assert.ok(Number.isInteger(job['timeout-minutes']) && job['timeout-minutes'] <= 30, `${name}: 30분 이하의 시간 제한이 없습니다`);
    assert.equal(job['continue-on-error'], undefined, `${name}: 실패가 숨겨집니다`);
    for (const s of job.steps) assert.equal(s['continue-on-error'], undefined, `${name}: 실패가 숨겨지는 단계가 있습니다`);
    const checkout = job.steps.find((s) => s.uses?.startsWith('actions/checkout'));
    assert.equal(checkout.with?.['persist-credentials'], false);
    assert.equal(job.steps.find((s) => s.uses?.startsWith('actions/setup-node')).with['node-version-file'], '.nvmrc');
    assert.ok(job.steps.some((s) => /node scripts\/check-links\.mjs/.test(s.run ?? '')), `${name}: 검사 스크립트를 실행하지 않습니다`);
  }
});
