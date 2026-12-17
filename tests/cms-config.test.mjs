// 기능: 관리 화면 설정(public/admin/config.yml)이 사이트 규칙과 어긋나지 않는지
// 관리 화면은 src/lib/rules.mjs를 불러올 수 없어 값을 따로 적어 둡니다. 한쪽만 고치면 이 테스트가 알려 줍니다.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { schemas, shapes } from '../src/content.schemas.ts';
import { CATEGORY_LABEL, DEFAULT_CATEGORY, DEFAULT_ORDER, MEMBER_GROUPS, PUBLICATION_FIELDS, isDoi } from '../src/lib/rules.mjs';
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

// ───────── 관리 화면의 칸 ↔ 내용 틀(src/content.schemas.ts) ─────────

// 관리 화면의 입력 폼 하나와, 그 내용이 통과해야 하는 틀
const forms = [
  ...['publications', 'news', 'members', 'research'].map((name) => ({ name, fields: collection(name).fields, shape: shapes[name] })),
  ...collection('settings').files.map((f) => ({ name: `settings/${f.name}`, fields: f.fields, shape: shapes[f.name] })),
];
// 뉴스의 "내용"은 파일 본문에 들어가므로 틀에 없습니다.
const inFrontmatter = (form) => form.fields.filter((f) => !(form.name === 'news' && f.name === 'body'));

test('관리 화면: 모든 입력 폼에 맞는 내용 틀이 있다', () => {
  for (const form of forms) assert.ok(form.shape, `${form.name}에 맞는 틀이 src/content.schemas.ts에 없습니다`);
});

test('관리 화면: 입력 칸은 모두 내용 틀에 있는 칸이다 (없으면 저장해도 사이트에 안 나옴)', () => {
  for (const form of forms) {
    const known = Object.keys(form.shape);
    for (const f of inFrontmatter(form)) assert.ok(known.includes(f.name), `${form.name}의 "${f.name}" 칸이 틀에 없습니다`);
  }
});

test('관리 화면: 사이트에 꼭 필요한 칸은 관리 화면에서도 필수다 (비워서 저장하면 배포가 막히므로)', () => {
  for (const form of forms) {
    for (const [key, type] of Object.entries(form.shape)) {
      if (type.isOptional()) continue;
      const f = form.fields.find((x) => x.name === key);
      assert.ok(f, `${form.name}: 꼭 필요한 "${key}" 칸이 관리 화면에 없습니다`);
      assert.notEqual(f.required, false, `${form.name}: "${key}"는 틀에서 필수인데 관리 화면에서는 비울 수 있습니다`);
    }
  }
});

test('관리 화면: 표시 순서의 기본값이 사이트 기본값과 같다', () => {
  assert.equal(field('members', 'order').default, DEFAULT_ORDER);
  assert.equal(field('research', 'order').default, DEFAULT_ORDER);
  assert.equal(schemas.members.parse({ name: '김', group: 'staff' }).order, DEFAULT_ORDER);
  assert.equal(schemas.research.parse({ image: '/images/research/r.png' }).order, DEFAULT_ORDER);
});

test('관리 화면: 비워도 되는 칸을 모두 빈 글자로 저장해도 틀을 통과한다 (관리 화면은 빈 칸을 \'\'로 저장함)', () => {
  // 필수 칸에는 그럴듯한 값을, 비워도 되는 칸에는 빈 글자를 넣어 저장한 것처럼 만든다.
  const sample = { doi: '10.1234/a', title: '제목', date: '2026-01-01', name: '김', group: 'researcher', image: '/images/research/r.png', category: 'etc' };
  for (const form of forms) {
    const saved = {};
    for (const f of inFrontmatter(form)) {
      if (f.required === false || !(f.name in sample)) saved[f.name] = f.widget === 'list' ? [] : '';
      else saved[f.name] = sample[f.name];
    }
    const name = form.name.replace('settings/', '');
    const r = schemas[name].safeParse(saved);
    assert.ok(r.success, `${form.name}: ${r.error?.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
  }
});
