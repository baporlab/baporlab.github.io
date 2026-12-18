// 기능: 관리 화면에서 논문을 저장할 때 DOI로 빈 칸을 바로 채움 (public/admin/doi-autofill.js, crossref.js)
// 실제 Crossref 대신 가짜 응답을 씁니다(인터넷 불필요).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as shared from '../public/admin/crossref.js';
import { NOTICE, autofill as autofillWith, lookup, onPreSave, planFill, savedText, statusText } from '../public/admin/doi-autofill.js';
import * as fillDoi from '../scripts/fill-doi.mjs';
import { AUTOFILL_FIELDS, DOI_PATTERN, normalizeDoi } from '../src/lib/rules.mjs';

const MESSAGE = {
  title: ['A <i>Study</i> of COVID\u201019'],
  author: [{ given: 'Gil\u2010Dong', family: 'Hong' }, { name: 'BAPOR Group' }, {}],
  'container-title': ['Journal &amp; Review'],
  'published-online': { 'date-parts': [[2026, 3, 9]] },
};
const META = { title: 'A Study of COVID-19', authors: ['Gil-Dong Hong', 'BAPOR Group'], journal: 'Journal & Review', date: '2026-03-09' };

/** 시험마다 찾은 결과 기억(cache)을 새로 씁니다. */
const autofill = (data, options) => autofillWith(data, { cache: new Map(), ...options });

/** 가짜 fetch: 부른 주소를 모으고 정해진 응답을 돌려줍니다. */
function fakeFetch(status = 200, message = MESSAGE) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, signal: init?.signal });
    return { status, ok: status >= 200 && status < 300, json: async () => ({ message }) };
  };
  return Object.assign(fn, { calls });
}

/** CMS가 넘기는 Immutable.js Map 대신 쓰는 작은 흉내(get, set, toJS). */
function fakeMap(obj) {
  return {
    get: (k) => obj[k],
    set: (k, v) => fakeMap({ ...obj, [k]: v }),
    toJS: () => structuredClone(obj),
  };
}

test('공통 규칙: 관리 화면용 DOI 정리와 채우는 칸이 사이트 규칙(rules.mjs)과 같다', () => {
  assert.deepEqual([...shared.AUTOFILL_FIELDS], [...AUTOFILL_FIELDS]);
  assert.equal(shared.DOI_PATTERN.source, DOI_PATTERN.source);
  for (const v of ['10.1234/A', ' https://doi.org/10.1234/a ', 'http://dx.doi.org/10.1/x', 'DOI: 10.5/y', 'doi:10.5/y', '', undefined, null, 'abc'])
    assert.equal(shared.normalizeDoi(v), normalizeDoi(v), String(v));
});

test('공통 규칙: 배포 때 자동 입력(fill-doi)도 같은 함수를 쓴다', () => {
  assert.equal(fillDoi.clean, shared.clean);
  assert.equal(fillDoi.pickDate, shared.pickDate);
  assert.equal(fillDoi.isEmpty, shared.isEmpty);
});

test('Crossref 응답 → 칸: 태그·HTML 문자를 풀고, 특수 하이픈은 보통 하이픈으로 바꾼다', () => {
  assert.deepEqual(shared.metaFromCrossref(MESSAGE), META);
  assert.equal(shared.clean('a\u2011b\u2010c'), 'a-b-c');
  assert.deepEqual(shared.metaFromCrossref({ publisher: 'P' }), { title: '', authors: [], journal: 'P', date: undefined });
});

test('저장 때 채움: 빈 칸만 채우고 적힌 값은 덮어쓰지 않으며, 주소째 넣은 DOI를 정리한다', async () => {
  const get = fakeFetch();
  const { changes, notice } = await autofill({ doi: 'https://doi.org/10.1234/AbC', title: '직접 쓴 제목', authors: [], journal: '', date: '' }, { fetch: get });
  assert.deepEqual(changes, { doi: '10.1234/AbC', authors: META.authors, journal: META.journal, date: META.date });
  assert.equal(notice, undefined);
  assert.equal(get.calls.length, 1);
  assert.equal(get.calls[0].url, 'https://api.crossref.org/works/10.1234%2FAbC');
  assert.ok(get.calls[0].signal instanceof AbortSignal, '시간 제한이 있어야 합니다');
});

test('저장 때 채움: 채울 칸이 없으면 Crossref에 묻지 않는다', async () => {
  const get = fakeFetch();
  const { changes } = await autofill({ doi: '10.1234/a', ...META }, { fetch: get });
  assert.deepEqual(changes, {});
  assert.equal(get.calls.length, 0);
});

test('저장 때 채움: 실패해도 저장은 그대로 하고 이유를 알린다 (없는 DOI, 서버 오류, 통신 실패, 제목 없음)', async () => {
  const empty = { doi: '10.1234/a', title: '', authors: [], journal: '', date: '' };
  assert.deepEqual(await autofill(empty, { fetch: fakeFetch(404) }), { changes: {}, notice: NOTICE.notFound });
  assert.deepEqual(await autofill(empty, { fetch: fakeFetch(503) }), { changes: {}, notice: NOTICE.failed });
  const offline = async () => { throw new TypeError('Failed to fetch'); };
  assert.deepEqual(await autofill({ ...empty, doi: 'doi: 10.1234/a' }, { fetch: offline }), { changes: { doi: '10.1234/a' }, notice: NOTICE.failed });
  const r = await autofill(empty, { fetch: fakeFetch(200, { ...MESSAGE, title: [] }) });
  assert.equal(r.notice, NOTICE.noTitle);
  assert.equal(r.changes.title, undefined);
  assert.equal(r.changes.journal, META.journal);
});

test('저장 때 채움: Crossref가 응답하지 않으면 정한 시간만 기다리고 저장을 진행한다', async () => {
  const hang = (url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  const t0 = Date.now();
  const r = await autofill({ doi: '10.1234/a' }, { fetch: hang, timeoutMs: 100 });
  assert.equal(r.notice, NOTICE.failed);
  assert.ok(Date.now() - t0 < 2000);
});

test('미리 찾기: 한 번 찾은 DOI는 다시 묻지 않고(대소문자 무시), 통신 실패는 기억하지 않는다', async () => {
  const cache = new Map();
  const get = fakeFetch();
  const a = await lookup('10.1234/A', { fetch: get, cache });
  const b = await lookup('10.1234/a', { fetch: get, cache });
  assert.equal(a.status, 'found');
  assert.deepEqual(b, a);
  assert.equal(get.calls.length, 1);
  let tries = 0;
  const flaky = async () => { tries++; throw new TypeError('Failed to fetch'); };
  assert.equal((await lookup('10.1/x', { fetch: flaky, cache })).status, 'failed');
  assert.equal((await lookup('10.1/x', { fetch: flaky, cache })).status, 'failed');
  assert.equal(tries, 2);
  assert.equal((await lookup('10.1/nf', { fetch: fakeFetch(404), cache })).status, 'notFound');
});

test('미리 찾기 표시: 찾음은 제목 일부와 연도·저널, 못 찾음·통신 실패·제목 없음은 할 일을 알린다', () => {
  assert.equal(statusText({ status: 'found', meta: META }), '찾았습니다: A Study of COVID-19 (2026, Journal & Review)');
  const long = statusText({ status: 'found', meta: { ...META, title: 'x'.repeat(100), journal: '', date: undefined } });
  assert.equal(long, `찾았습니다: ${'x'.repeat(70)}…`);
  assert.match(statusText({ status: 'notFound' }), /^찾지 못했습니다/);
  assert.match(statusText({ status: 'failed' }), /저장할 때 다시 찾습니다/);
  assert.match(statusText({ status: 'found', meta: { ...META, title: '' } }), /제목이 없습니다/);
});

test('저장한 뒤 알림: 목록은 게재일 순서라 논문이 어느 날짜 자리에 있는지 알린다', () => {
  assert.equal(savedText({ doi: '10.1/a', title: 'Short', date: '2019-07-06' }), '저장했습니다: "Short". 논문 목록은 게재일 순서라 이 논문은 2019-07-06 자리에 있습니다.');
  assert.match(savedText({ doi: '10.1/a', title: '', date: '' }), /^저장했습니다: DOI 10\.1\/a\. 게재일이 아직 없어/);
});

test('미리 채우기: 빈 칸만 채우고, 직접 쓴 값은 그대로 둔다', () => {
  const empty = { title: '', journal: '', date: '', authors: [] };
  assert.deepEqual(planFill(META, empty, {}), META);
  assert.deepEqual(planFill(META, { title: '내 제목', journal: '', date: '2026-01-01', authors: ['나'] }, {}), { journal: META.journal });
  // 저자 항목만 만들어 두고 비운 경우도 빈 칸
  assert.deepEqual(planFill(META, { ...empty, authors: ['', ''] }, {}).authors, META.authors);
  // 이미 같은 값이면 다시 넣지 않음
  assert.deepEqual(planFill(META, META, META), {});
  // 찾은 값이 비면 넣지 않음
  assert.deepEqual(planFill({ title: '', authors: [], journal: '', date: undefined }, empty, {}), {});
});

test('미리 채우기: DOI를 바꾸면 앞서 미리 채운 칸은 새 값으로, 그사이 사람이 고친 칸은 그대로', () => {
  const old = { title: 'Old', journal: 'Old J', date: '2020-01-01', authors: ['A', 'B'] };
  const now = { ...old, journal: '고친 저널' };
  assert.deepEqual(planFill(META, now, old), { title: META.title, date: META.date, authors: META.authors });
  assert.deepEqual(planFill(META, { ...old, authors: ['A', 'B', 'C'] }, old).authors, undefined, '저자를 더했으면 그대로');
});

test('저장 직전 이벤트: 논문만 바꾸고, 바꾼 칸을 CMS의 data에 넣어 돌려준다', async (t) => {
  const real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = fakeFetch();
  const news = fakeMap({ collection: 'news', data: fakeMap({ title: '' }) });
  assert.equal(await onPreSave({ entry: news }), undefined);
  const pub = fakeMap({ collection: 'publications', data: fakeMap({ doi: '10.1234/a', title: '', authors: [], news: true }) });
  const out = await onPreSave({ entry: pub });
  assert.deepEqual(out.toJS(), { doi: '10.1234/a', news: true, ...META });
  const full = fakeMap({ collection: 'publications', data: fakeMap({ doi: '10.1234/a', ...META }) });
  assert.equal(await onPreSave({ entry: full }), undefined, '바꿀 것이 없으면 그대로 저장');
});

test('관리 화면에서 불러오면 저장 직전·직후 이벤트(preSave, postSave)에 등록한다', async (t) => {
  const registered = [];
  globalThis.CMS = { registerEventListener: (l) => registered.push(l) };
  t.after(() => { delete globalThis.CMS; });
  await import(`../public/admin/doi-autofill.js?register=${Date.now()}`);
  assert.deepEqual(registered.map((l) => l.name), ['preSave', 'postSave']);
  for (const l of registered) assert.equal(typeof l.handler, 'function');
});
