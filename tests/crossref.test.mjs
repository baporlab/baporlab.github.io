// 기능: 관리 화면에서 논문을 저장할 때 DOI로 빈 칸을 바로 채움 (public/admin/doi-autofill.js, crossref.js)
// 실제 Crossref 대신 가짜 응답을 씁니다(인터넷 불필요).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as shared from '../public/admin/crossref.js';
import { NOTICE, autofill, onPreSave } from '../public/admin/doi-autofill.js';
import * as fillDoi from '../scripts/fill-doi.mjs';
import { AUTOFILL_FIELDS, normalizeDoi } from '../src/lib/rules.mjs';

const MESSAGE = {
  title: ['A <i>Study</i> of COVID\u201019'],
  author: [{ given: 'Gil\u2010Dong', family: 'Hong' }, { name: 'BAPOR Group' }, {}],
  'container-title': ['Journal &amp; Review'],
  'published-online': { 'date-parts': [[2026, 3, 9]] },
};
const META = { title: 'A Study of COVID-19', authors: ['Gil-Dong Hong', 'BAPOR Group'], journal: 'Journal & Review', date: '2026-03-09' };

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

test('관리 화면에서 불러오면 저장 직전 이벤트(preSave)에 등록한다', async (t) => {
  const registered = [];
  globalThis.CMS = { registerEventListener: (l) => registered.push(l) };
  t.after(() => { delete globalThis.CMS; });
  await import(`../public/admin/doi-autofill.js?register=${Date.now()}`);
  assert.equal(registered.length, 1);
  assert.equal(registered[0].name, 'preSave');
  assert.equal(typeof registered[0].handler, 'function');
});
