// 기능: 논문 정보 자동 입력이 Crossref 응답에 따라 하는 일 (가짜 Crossref 서버로 확인, 인터넷을 쓰지 않음)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { parse } from 'yaml';
import { ROOT, makeSite, removeSite, runNodeAsync } from './helpers.mjs';

const SCRIPT = path.join(ROOT, 'scripts/fill-doi.mjs');
const PUB = 'src/content/publications';

// 가짜 Crossref: DOI 끝말에 따라 다르게 답합니다.
const hits = {};
let server;
let api;
before(async () => {
  server = http.createServer((req, res) => {
    const doi = decodeURIComponent(req.url.split('/works/')[1] ?? '');
    hits[doi] = (hits[doi] ?? 0) + 1;
    if (doi.endsWith('/missing')) return res.writeHead(404).end('Resource not found.');
    if (doi.endsWith('/down')) return res.writeHead(503).end('busy');
    if (doi.endsWith('/flaky') && hits[doi] < 2) return res.writeHead(500).end('oops');
    // 응답하지 않는 Crossref: 첫 번째는 아무것도 보내지 않고, 두 번째는 머리만 보내고 본문을 끝내지 않습니다.
    if (doi.endsWith('/silent')) return hits[doi] === 1 ? undefined : void res.writeHead(200, { 'content-type': 'application/json' }).write('{"message":');
    const message = doi.endsWith('/untitled')
      ? { 'container-title': ['Journal'], issued: { 'date-parts': [[2026, 1, 2]] } }
      : {
          title: ['A <i>good</i> &amp; short title'],
          author: [{ given: 'Gil-Dong', family: 'Hong' }, { name: 'BAPOR Group' }],
          'container-title': ['Journal of Tests'],
          'published-online': { 'date-parts': [[2026, 3, 9]] },
          issued: { 'date-parts': [[2026]] },
        };
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ message }));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  api = `http://127.0.0.1:${server.address().port}/works/`;
});
after(() => {
  server.closeAllConnections();
  server.close();
});

/** 논문 파일들을 만든 가짜 사이트에서 fill-doi를 돌리고, 결과 파일을 읽어 돌려줍니다. */
async function fill(pubs, { actions = false, env: extra = {} } = {}) {
  const dir = makeSite(Object.fromEntries(Object.entries(pubs).map(([name, text]) => [`${PUB}/${name}.yml`, text])));
  try {
    const summaryFile = path.join(dir, 'summary.md');
    const env = { CROSSREF_API: api, CROSSREF_RETRY_MS: '1', ...(actions ? { GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: summaryFile } : {}), ...extra };
    const r = await runNodeAsync([SCRIPT], dir, env);
    const data = Object.fromEntries(Object.keys(pubs).map((name) => [name, parse(fs.readFileSync(path.join(dir, PUB, `${name}.yml`), 'utf8'))]));
    return { ...r, data, summary: fs.existsSync(summaryFile) ? fs.readFileSync(summaryFile, 'utf8') : '' };
  } finally {
    removeSite(dir);
  }
}

test('DOI만 넣은 논문에 제목·저자·저널·게재일을 채운다', async () => {
  const r = await fill({ a: 'doi: https://doi.org/10.1234/ok\nnews: true\nnews_title: 한글 제목\n' });
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(r.data.a, {
    doi: '10.1234/ok',
    title: 'A good & short title',
    authors: ['Gil-Dong Hong', 'BAPOR Group'],
    journal: 'Journal of Tests',
    date: '2026-03-09',
    news: true,
    news_title: '한글 제목',
  });
  assert.match(r.out, /DOI 자동 입력: 1개 파일 갱신$/m);
});

test('이미 적어 둔 값은 덮어쓰지 않고 빈 칸만 채운다', async () => {
  const r = await fill({ a: 'doi: 10.1234/ok\ntitle: 직접 쓴 제목\n' });
  assert.equal(r.data.a.title, '직접 쓴 제목');
  assert.equal(r.data.a.journal, 'Journal of Tests');
});

test('Crossref에 없는 DOI는 다시 시도하지 않고, 어떤 논문이 왜 빠졌는지 알린다 (배포는 막지 않음)', async () => {
  const r = await fill({ a: 'doi: 10.1234/missing\n', b: 'doi: 10.1234/ok\n' });
  assert.equal(r.code, 0, '논문 하나가 실패해도 종료 코드는 0이어야 합니다');
  assert.equal(hits['10.1234/missing'], 1);
  assert.equal(r.data.a.title, undefined);
  assert.equal(r.data.b.title, 'A good & short title', '다른 논문은 그대로 채워져야 합니다');
  assert.match(r.out, /1개 실패/);
  assert.match(r.err, /publications\/a\.yml \(DOI 10\.1234\/missing\): Crossref에서 찾지 못한 DOI입니다/);
  assert.match(r.err, /Publications 페이지에 나오지 않습니다/);
});

test('잠깐의 통신 문제는 다시 시도해서 채운다', async () => {
  const r = await fill({ a: 'doi: 10.1234/flaky\n' });
  assert.equal(r.code, 0, r.err);
  assert.equal(r.data.a.title, 'A good & short title');
  assert.equal(hits['10.1234/flaky'], 2);
  assert.doesNotMatch(r.out, /실패/);
});

test('계속 응답이 없으면 세 번 시도한 뒤 다음에 다시 시도한다고 알린다', async () => {
  const r = await fill({ a: 'doi: 10.1234/down\n' });
  assert.equal(r.code, 0);
  assert.equal(hits['10.1234/down'], 3);
  assert.match(r.err, /지금은 정보를 가져오지 못했습니다 \(Crossref 503\)\. 다음에 저장할 때 다시 시도합니다/);
});

test('Crossref에 제목이 없는 논문은 직접 입력하라고 알린다', async () => {
  const r = await fill({ a: 'doi: 10.1234/untitled\n' });
  assert.equal(r.data.a.journal, 'Journal');
  assert.match(r.err, /Crossref에 제목이 등록되어 있지 않습니다/);
});

test('Actions: 실패한 논문이 그 파일에 붙은 노란 알림과 요약 표에 남는다', async () => {
  const r = await fill({ a: 'doi: 10.1234/missing\n' }, { actions: true });
  assert.equal(r.code, 0);
  assert.match(r.out, /^::warning file=src\/content\/publications\/a\.yml,title=논문 정보 자동 입력 실패::DOI 10\.1234\/missing: Crossref에서 찾지 못한/m);
  assert.match(r.summary, /### 논문 정보를 채우지 못했습니다/);
  assert.match(r.summary, /\| src\/content\/publications\/a\.yml \| 10\.1234\/missing \| Crossref에서 찾지 못한/);
});

test('Actions: 모두 채웠으면 알림도 요약도 남기지 않는다', async () => {
  const r = await fill({ a: 'doi: 10.1234/ok\n' }, { actions: true });
  assert.doesNotMatch(r.out, /::warning/);
  assert.equal(r.summary, '');
});

test('Crossref가 응답하지 않으면 정해진 시간만 기다리고 넘어간다 (배포가 멈추지 않음)', { timeout: 10000 }, async () => {
  const started = Date.now();
  const r = await fill({ a: 'doi: 10.1234/silent\n', b: 'doi: 10.1234/ok\n' }, { env: { CROSSREF_TIMEOUT_MS: '200' } });
  assert.equal(r.code, 0, r.err);
  assert.ok(Date.now() - started < 5000, '시간 제한이 걸리지 않았습니다');
  assert.equal(hits['10.1234/silent'], 3, '응답이 없을 때도 정해진 횟수만큼 다시 시도합니다');
  assert.equal(r.data.a.title, undefined);
  assert.equal(r.data.b.title, 'A good & short title', '다른 논문은 그대로 채워져야 합니다');
  assert.match(r.err, /10\.1234\/silent.*0\.2초 안에 응답하지 않음/);
});
