// 기능: 함께 쓰는 규칙(src/lib/rules.mjs) — DOI 정리, 뉴스 분류, 구성원 구분
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATEGORY_LABEL, DEFAULT_CATEGORY, MEMBER_GROUPS, doiKey, doiUrl, isDoi, normalizeDoi } from '../src/lib/rules.mjs';

test('DOI 정리: 주소와 doi: 머리말을 떼고 대소문자는 그대로 둔다', () => {
  assert.equal(normalizeDoi('https://doi.org/10.1007/S10877-026-01427-x'), '10.1007/S10877-026-01427-x');
  assert.equal(normalizeDoi('http://dx.doi.org/10.1234/abc'), '10.1234/abc');
  assert.equal(normalizeDoi('  doi: 10.1234/abc  '), '10.1234/abc');
  assert.equal(normalizeDoi('10.1234/abc'), '10.1234/abc');
  assert.equal(normalizeDoi(undefined), '');
});

test('DOI 모양 검사: 10.으로 시작하는 DOI만 받고, 주소째 붙여 넣은 것도 받는다', () => {
  for (const ok of ['10.1007/s10877-026-01427-x', 'https://doi.org/10.3390/jcm15135034', 'doi:10.1234/a(b)c']) assert.equal(isDoi(ok), true, ok);
  for (const bad of ['', 'abc/def', '10.12/x', '10.1234/', 'https://example.org/10.1234/a', '10.1234/a b']) assert.equal(isDoi(bad), false, bad);
});

test('DOI 비교값: 주소 형태와 대소문자가 달라도 같은 논문으로 본다', () => {
  assert.equal(doiKey('https://doi.org/10.1234/ABC'), doiKey('10.1234/abc'));
  assert.notEqual(doiKey('10.1234/abc'), doiKey('10.1234/abd'));
});

test('DOI 링크: 어떤 형태로 적어도 https://doi.org/ 주소 하나로 만든다', () => {
  assert.equal(doiUrl('10.1234/abc'), 'https://doi.org/10.1234/abc');
  assert.equal(doiUrl('https://doi.org/10.1234/abc'), 'https://doi.org/10.1234/abc');
  assert.equal(doiUrl('doi: 10.1234/abc'), 'https://doi.org/10.1234/abc');
});

test('뉴스 분류: 기본 분류가 목록 안에 있고, 모든 분류에 화면 이름이 있다', () => {
  assert.ok(DEFAULT_CATEGORY in CATEGORY_LABEL);
  for (const [value, label] of Object.entries(CATEGORY_LABEL)) assert.ok(label.length > 0, value);
});

test('구성원 구분: 값이 겹치지 않고 모두 화면 이름이 있다', () => {
  const keys = MEMBER_GROUPS.map((g) => g.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const g of MEMBER_GROUPS) assert.ok(g.label.length > 0, g.key);
});
