// 기능: 함께 쓰는 규칙(src/lib/rules.mjs) — DOI 정리, 뉴스 분류, 구성원 구분
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CATEGORY_LABEL,
  DEFAULT_CATEGORY,
  MEMBER_GROUPS,
  OPTIMIZABLE_IMAGE,
  WEB_IMAGE,
  doiKey,
  doiUrl,
  imageFile,
  isDoi,
  normalizeDoi,
  uniqueByDoi,
  usableWidths,
} from '../src/lib/rules.mjs';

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

test('같은 DOI 하나만: 형태만 달라도 한 번만 남기고, 제목이 있는 쪽을 남기며 순서는 그대로 둔다', () => {
  const a = { doi: '10.1/A', title: '' };
  const b = { doi: '10.2/b', title: 'B' };
  const c = { doi: 'https://doi.org/10.1/a', title: 'C' };
  const d = { doi: 'doi: 10.2/B', title: 'D' };
  assert.deepEqual(uniqueByDoi([a, b, c, d]), [c, b]);
  assert.deepEqual(uniqueByDoi([b, a]), [b, a]);
  assert.deepEqual(uniqueByDoi([]), []);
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

test('이미지 주소: 내용 파일의 /images/… 주소를 src/assets/images/ 아래 파일로 바꾼다', () => {
  assert.equal(imageFile('/images/team/kim.jpg'), 'src/assets/images/team/kim.jpg');
  assert.equal(imageFile('/images/uploads/a%20b.png'), 'src/assets/images/uploads/a b.png');
  assert.equal(imageFile('/images/team/%EA%B9%80.jpg'), 'src/assets/images/team/김.jpg');
});

test('이미지 주소: 외부 주소나 다른 경로는 바꾸지 않는다', () => {
  for (const url of ['https://example.org/a.jpg', '/other/a.jpg', 'images/a.jpg', '', undefined]) assert.equal(imageFile(url), undefined, String(url));
});

test('이미지 형식: 사진 파일은 대소문자와 관계없이 작게 만들 대상이고, svg는 그대로 내보낸다', () => {
  for (const f of ['a.jpg', 'a.JPG', 'a.jpeg', 'a.PNG', 'a.webp', 'a.gif']) assert.ok(OPTIMIZABLE_IMAGE.test(f), f);
  assert.equal(OPTIMIZABLE_IMAGE.test('a.svg'), false);
  assert.ok(WEB_IMAGE.test('a.svg'));
  assert.equal(WEB_IMAGE.test('IMG_0001.HEIC'), false, '아이폰 HEIC는 브라우저가 못 보여 주는 형식입니다');
});

test('이미지 너비: 원본보다 크게 늘리지 않고, 원본이 작으면 원본 크기까지만 만든다', () => {
  assert.deepEqual(usableWidths([480, 800, 1200, 1600], 3300), [480, 800, 1200, 1600]);
  assert.deepEqual(usableWidths([480, 800, 1200, 1600], 1440), [480, 800, 1200, 1440]);
  assert.deepEqual(usableWidths([480, 800, 1200], 665), [480, 665]);
  assert.deepEqual(usableWidths([200, 400, 600, 800], 100), [100]);
  assert.deepEqual(usableWidths([800, 1600], 800), [800]);
});
