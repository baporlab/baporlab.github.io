// 기능: 관리 화면 설정(public/admin/config.yml)이 사이트 규칙과 어긋나지 않는지
// 관리 화면은 src/lib/rules.mjs를 불러올 수 없어 값을 따로 적어 둡니다. 한쪽만 고치면 이 테스트가 알려 줍니다.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATEGORY_LABEL, DEFAULT_CATEGORY, MEMBER_GROUPS, PUBLICATION_FIELDS, isDoi } from '../src/lib/rules.mjs';
import { cmsCollection as collection, cmsField as field } from './helpers.mjs';

const values = (f) => f.options.map((o) => o.value);

test('관리 화면: 뉴스 분류 선택지가 사이트의 분류 목록과 같다', () => {
  const f = field('news', 'category');
  assert.deepEqual(values(f).sort(), Object.keys(CATEGORY_LABEL).sort());
  assert.equal(f.default, DEFAULT_CATEGORY);
});

test('관리 화면: 구성원 구분 선택지가 사이트의 구분 목록과 같다', () => {
  const f = field('members', 'group');
  assert.deepEqual(values(f).sort(), MEMBER_GROUPS.map((g) => g.key).sort());
  assert.ok(values(f).includes(f.default));
});

test('관리 화면: 논문 입력 칸이 논문 파일의 칸 목록과 같다', () => {
  assert.deepEqual(collection('publications').fields.map((f) => f.name).sort(), [...PUBLICATION_FIELDS].sort());
});

test('관리 화면: DOI 입력 검사와 빌드 전 검사가 같은 것을 받고 같은 것을 막는다', () => {
  const pattern = new RegExp(field('publications', 'doi').pattern[0]);
  const samples = [
    '10.1007/s10877-026-01427-x',
    'https://doi.org/10.1007/s10877-026-01427-x',
    'http://dx.doi.org/10.1234/abc',
    'doi: 10.1234/abc',
    '  10.1234/abc  ',
    '10.3346/jkms.2024.39.e241',
    '',
    'abc',
    '10.12/x',
    'https://example.org/10.1234/abc',
    '10.1234/a b',
    'www.doi.org/10.1234/abc',
  ];
  for (const s of samples) assert.equal(pattern.test(s), isDoi(s), `"${s}"`);
});
