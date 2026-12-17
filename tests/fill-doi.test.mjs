import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { clean, isEmpty, normalizeDoi, pickDate } from '../scripts/fill-doi.mjs';
import { ROOT, makeSite, removeSite, runNode } from './helpers.mjs';

const SCRIPT = path.join(ROOT, 'scripts/fill-doi.mjs');
const PUB = 'src/content/publications';
const FULL = 'title: T\nauthors:\n  - A B\njournal: J\ndate: 2026-03-09\nnews: false\n';

test('normalizeDoi: 주소와 doi: 머리말을 떼고 대소문자는 그대로 둔다', () => {
  assert.equal(normalizeDoi('https://doi.org/10.1007/S10877-026-01427-x'), '10.1007/S10877-026-01427-x');
  assert.equal(normalizeDoi('http://dx.doi.org/10.1234/abc'), '10.1234/abc');
  assert.equal(normalizeDoi('  doi: 10.1234/abc  '), '10.1234/abc');
  assert.equal(normalizeDoi('10.1234/abc'), '10.1234/abc');
  assert.equal(normalizeDoi(undefined), '');
});

test('clean: 태그를 지우고 HTML 문자 표기를 풀고 공백을 하나로 줄인다', () => {
  assert.equal(clean('<i>Foo</i> &amp; bar&#x2014;baz \n  x'), 'Foo & bar—baz x');
  assert.equal(clean('a&nbsp;b &#39;c&#39; &lt;d&gt;'), "a b 'c' <d>");
  assert.equal(clean('R&unknown;D'), 'R&unknown;D');
  assert.equal(clean(undefined), '');
});

test('pickDate: 월·일까지 있는 날짜를 연도만 있는 날짜보다 먼저 쓴다', () => {
  const m = { issued: { 'date-parts': [[2026]] }, 'published-online': { 'date-parts': [[2026, 3, 9]] } };
  assert.equal(pickDate(m), '2026-03-09');
});

test('pickDate: 같은 자세함이면 가장 이른 날짜를 쓴다', () => {
  const m = {
    'published-print': { 'date-parts': [[2025, 5, 1]] },
    'published-online': { 'date-parts': [[2025, 3, 2]] },
  };
  assert.equal(pickDate(m), '2025-03-02');
});

test('pickDate: 빠진 월·일은 01로 채우고, 날짜가 없으면 undefined', () => {
  assert.equal(pickDate({ issued: { 'date-parts': [[2024]] } }), '2024-01-01');
  assert.equal(pickDate({ issued: { 'date-parts': [[2024, 7]] } }), '2024-07-01');
  assert.equal(pickDate({}), undefined);
  assert.equal(pickDate({ issued: { 'date-parts': [[null]] } }), undefined);
});

test('isEmpty: 없는 값, 빈 글자, 빈 목록만 비었다고 본다', () => {
  for (const v of [undefined, null, '', []]) assert.equal(isEmpty(v), true);
  for (const v of ['a', ['a'], 0, false]) assert.equal(isEmpty(v), false);
});

test('불러오기만 하면 파일을 읽거나 고치지 않는다', () => {
  // 논문 폴더가 없는 빈 폴더에서 불러온다. 본문이 실행되면 폴더를 못 찾아 실패한다.
  const dir = makeSite();
  try {
    const r = runNode(['--input-type=module', '-e', `await import(${JSON.stringify(pathToFileURL(SCRIPT).href)})`], dir);
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, '');
  } finally {
    removeSite(dir);
  }
});

test('직접 실행: 다 채워진 논문은 그대로 두고, DOI 주소만 정리한다 (Crossref 조회 없음)', () => {
  const dir = makeSite({
    [`${PUB}/done.yml`]: `doi: 10.1234/done\n${FULL}`,
    [`${PUB}/url.yml`]: `news_title: 한글 제목\ndoi: https://doi.org/10.1234/url\n${FULL}`,
  });
  try {
    const r = runNode([SCRIPT], dir);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /DOI 자동 입력: 1개 파일 갱신/);
    assert.equal(fs.readFileSync(path.join(dir, PUB, 'done.yml'), 'utf8'), `doi: 10.1234/done\n${FULL}`);
    // 주소가 정리되고 필드 순서가 doi → … → news → news_title 로 맞춰진다.
    assert.equal(fs.readFileSync(path.join(dir, PUB, 'url.yml'), 'utf8'), `doi: 10.1234/url\n${FULL}news_title: 한글 제목\n`);
  } finally {
    removeSite(dir);
  }
});

test('직접 실행: 링크(symlink)를 거친 경로로 실행해도 동작한다', () => {
  const dir = makeSite({ [`${PUB}/url.yml`]: `doi: doi:10.1234/url\n${FULL}` });
  try {
    const link = path.join(dir, 'scripts-link');
    fs.symlinkSync(path.join(ROOT, 'scripts'), link, 'dir');
    const r = runNode([path.join(link, 'fill-doi.mjs')], dir);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /DOI 자동 입력: 1개 파일 갱신/);
  } finally {
    removeSite(dir);
  }
});
