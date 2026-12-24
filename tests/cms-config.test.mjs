// 기능: 관리 화면 설정(public/admin/config.yml)이 사이트 규칙과 어긋나지 않는지
// 관리 화면은 src/lib/rules.mjs를 불러올 수 없어 값을 따로 적어 둡니다. 한쪽만 고치면 이 테스트가 알려 줍니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { schemas, shapes } from '../src/content.schemas.ts';
import { CATEGORY_LABEL, DEFAULT_CATEGORY, DEFAULT_POSITION, IMAGE_DIR, MEMBER_GROUPS, OPENING_POSITIONS, PUBLICATION_FIELDS, imageFile, isDoi } from '../src/lib/rules.mjs';
import { ROOT, cms, cmsCollection as collection, cmsField as field, cmsMenu, tags } from './helpers.mjs';

const values = (f) => f.options.map((o) => o.value);

test('관리 화면: 뉴스 분류 선택지가 사이트의 분류 목록과 같다', () => {
  const f = field('news', 'category');
  assert.deepEqual(values(f).sort(), Object.keys(CATEGORY_LABEL).sort());
  assert.equal(f.default, DEFAULT_CATEGORY);
});

test('관리 화면: 메뉴는 모집 공고, 뉴스가 앞에 오고 나머지는 구분선 뒤에 모두 남아 있다', () => {
  assert.deepEqual(cmsMenu.slice(0, 3), ['openings', 'news', '-']);
  assert.deepEqual(cmsMenu.slice(3).sort(), ['members', 'publications', 'research', 'settings']);
});

test('관리 화면: 모집 분야 선택지와 이름이 사이트의 목록과 같다', () => {
  const f = field('openings', 'position');
  assert.deepEqual(Object.fromEntries(f.options.map((o) => [o.value, o.label])), { ...OPENING_POSITIONS });
  assert.equal(f.default, DEFAULT_POSITION);
});

test('관리 화면: 모집 공고는 제목만 꼭 적으면 되고, 새 공고는 공개로 시작한다', () => {
  const fields = collection('openings').fields;
  // 분야와 공개 여부는 기본값이 채워져 있어 담당자가 따로 고르지 않아도 됩니다.
  const mustType = fields.filter((f) => f.required !== false && f.default === undefined).map((f) => f.name);
  assert.deepEqual(mustType, ['title']);
  assert.equal(field('openings', 'published').default, true);
  // 게시 시작일: 선택, 날짜·시각, 한국 시간이 붙어 저장됨(예: 2027-01-05T09:00+09:00). 시간대가 빠져도 사이트는 한국 시간으로 읽음
  const at = field('openings', 'publish_at');
  assert.equal(at.widget, 'datetime');
  assert.equal(at.required, false);
  assert.equal(at.format, 'YYYY-MM-DDTHH:mmZ');
  assert.match(at.hint, /한국 시간/);
  const c = collection('openings');
  assert.ok(c.sortable_fields.fields.includes('publish_at'));
  assert.match(c.summary, /publish_at \| date\(/, '목록에서 예약 공고를 알아보게 게시 시작일을 보임');
  assert.ok(schemas.openings.safeParse({ title: 'x', publish_at: '2027-01-05T09:00+09:00' }).success);
  assert.ok(!schemas.openings.safeParse({ title: 'x', publish_at: '다음 주' }).success);
  assert.equal(field('openings', 'deadline').required, false);
  for (const f of fields) assert.match(f.label, /[가-힣]/, `${f.name} 칸의 이름은 한국어로 적습니다`);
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
  ...['openings', 'publications', 'news', 'members', 'research'].map((name) => ({ name, fields: collection(name).fields, shape: shapes[name] })),
  ...collection('settings').files.map((f) => ({ name: `settings/${f.name}`, fields: f.fields, shape: shapes[f.name] })),
];
// 뉴스와 모집 공고의 "내용"은 파일 본문에 들어가므로 틀에 없습니다.
const inFrontmatter = (form) => form.fields.filter((f) => !(['news', 'openings'].includes(form.name) && f.name === 'body'));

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

test('관리 화면: 구성원은 숫자로 순서를 넣지 않고, 구성원 순서 목록에서 끌어서 정한다', () => {
  assert.equal(collection('members').fields.find((f) => f.name === 'order'), undefined, '구성원 폼에 숫자 순서 칸이 남아 있습니다');
  const team = collection('settings').files.find((f) => f.name === 'team');
  assert.equal(team.file, 'src/content/settings/team.yml');
  const list = team.fields.find((f) => f.name === 'order');
  assert.equal(list.widget, 'list');
  // 목록 값은 구성원 파일 이름(relation의 기본 값)이어야 사이트(src/lib/data.ts)가 알아봅니다.
  assert.equal(list.field.widget, 'relation');
  assert.equal(list.field.collection, 'members');
  assert.equal(list.field.value_field, undefined);
  assert.deepEqual(schemas.team.parse({}).order, []);
});

test('관리 화면: 구성원의 퇴사 스위치는 꺼진 채로 시작하고, 퇴사한 분만 골라 볼 수 있다', () => {
  const left = field('members', 'left');
  assert.equal(left.widget, 'boolean');
  assert.equal(left.default, false, '새 구성원이 처음부터 숨겨지면 안 됩니다');
  assert.ok(collection('members').view_filters.some((f) => f.field === 'left' && f.pattern === true));
});

test('관리 화면: 연구 이미지는 숫자로 순서를 넣지 않고, 연구 이미지 순서 목록에서 끌어서 정한다', () => {
  assert.equal(collection('research').fields.find((f) => f.name === 'order'), undefined, '연구 이미지 폼에 숫자 순서 칸이 남아 있습니다');
  assert.ok(!collection('research').summary.includes('order'), '목록 요약에 옛 순서 숫자가 남아 있습니다');
  assert.ok(!collection('research').sortable_fields.fields.includes('order'));
  const setting = collection('settings').files.find((f) => f.name === 'research_order');
  assert.equal(setting.file, 'src/content/settings/research_order.yml');
  const list = setting.fields.find((f) => f.name === 'order');
  assert.equal(list.widget, 'list');
  assert.equal(list.collapsed, true);
  assert.equal(list.add_to_top, false, '새 항목은 끝에 붙어야 합니다');
  assert.equal(list.summary, `{{fields.${list.field.name}}}`);
  // 목록 값은 연구 이미지 파일 이름(relation의 기본 값)이어야 사이트(src/lib/data.ts)가 알아봅니다.
  assert.equal(list.field.widget, 'relation');
  assert.equal(list.field.collection, 'research');
  assert.equal(list.field.value_field, undefined);
  assert.deepEqual(schemas.research_order.parse({}).order, []);
  // 예전 파일에 남은 숫자는 받기만 하고 기본값을 넣지 않는다
  assert.equal(schemas.research.parse({ image: '/images/research/r.png' }).order, undefined);
});

test('관리 화면: 비워도 되는 칸을 모두 빈 글자로 저장해도 틀을 통과한다 (관리 화면은 빈 칸을 \'\'로 저장함)', () => {
  // 필수 칸에는 그럴듯한 값을, 비워도 되는 칸에는 빈 글자를 넣어 저장한 것처럼 만든다.
  const sample = { doi: '10.1234/a', title: '제목', date: '2026-01-01', name: '김', group: 'researcher', image: '/images/research/r.png', category: 'etc' };
  for (const form of forms) {
    const saved = {};
    for (const f of inFrontmatter(form)) {
      if (f.widget === 'boolean') saved[f.name] = false;
      else if (f.required === false || !(f.name in sample)) saved[f.name] = f.widget === 'list' ? [] : '';
      else saved[f.name] = sample[f.name];
    }
    const name = form.name.replace('settings/', '');
    const r = schemas[name].safeParse(saved);
    assert.ok(r.success, `${form.name}: ${r.error?.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
  }
});

// ───────── 이미지를 올리는 폴더 ─────────

/** 설정 어디에 있든 media_folder / public_folder 짝을 모두 찾습니다. */
function mediaPairs(node, where = 'config.yml', out = []) {
  if (Array.isArray(node)) node.forEach((n, i) => mediaPairs(n, `${where}[${n?.name ?? i}]`, out));
  else if (node && typeof node === 'object') {
    if ('media_folder' in node || 'public_folder' in node) out.push({ where, media: node.media_folder, pub: node.public_folder });
    for (const [k, v] of Object.entries(node)) if (typeof v === 'object') mediaPairs(v, `${where}.${k}`, out);
  }
  return out;
}

test('관리 화면: 이미지를 올리는 폴더가 모두 src/assets/images/ 아래이고, 내용 파일에 적히는 주소와 짝이 맞는다', () => {
  const pairs = mediaPairs(cms);
  assert.ok(pairs.length >= 4, '이미지 폴더 설정을 찾지 못했습니다');
  for (const { where, media, pub } of pairs) {
    assert.ok(media && pub, `${where}: media_folder와 public_folder를 함께 적어야 합니다`);
    const folder = media.replace(/^\//, '');
    assert.ok(folder.startsWith(IMAGE_DIR), `${where}: ${media} 는 ${IMAGE_DIR} 아래가 아닙니다. 여기 올린 사진은 작게 만들어지지 않고 사이트에도 안 나옵니다`);
    // 관리 화면이 적는 주소(public_folder/파일)를 사이트가 파일로 바꿨을 때, 관리 화면이 저장한 위치(media_folder/파일)여야 합니다.
    assert.equal(imageFile(`${pub}/photo.jpg`), `${folder}/photo.jpg`, `${where}: ${pub} ↔ ${media} 짝이 맞지 않습니다`);
  }
});

test('관리 화면 프로그램: 정해진 버전을 불러오고, 원본과 같은 파일일 때만 실행한다(integrity)', () => {
  const scripts = tags(fs.readFileSync(path.join(ROOT, 'public/admin/index.html'), 'utf8'), 'script');
  const remote = scripts.filter((x) => /^https?:/.test(x.src ?? ''));
  assert.equal(remote.length, 1, '밖에서 불러오는 스크립트는 CMS 하나뿐이어야 합니다');
  const [s] = remote;
  assert.match(s.src, /^https:\/\/unpkg\.com\/@sveltia\/cms@\d+\.\d+\.\d+\/dist\/sveltia-cms\.js$/, '버전을 정확히 적어야 합니다(@latest나 버전 없는 주소는 안 됨)');
  assert.match(s.integrity ?? '', /^sha384-[A-Za-z0-9+/]{64}$/, 'integrity 값이 없거나 모양이 틀립니다 (README "3-6. 유지보수 방법")');
  assert.equal(s.crossorigin, 'anonymous', 'integrity를 확인하려면 crossorigin="anonymous"가 있어야 합니다');
});

test('관리 화면: 논문 저장 때 DOI로 빈 칸을 채우는 스크립트를 CMS 다음에 불러온다', () => {
  const scripts = tags(fs.readFileSync(path.join(ROOT, 'public/admin/index.html'), 'utf8'), 'script');
  assert.deepEqual(scripts.slice(1), [{ type: 'module', src: './doi-autofill.js' }], 'CMS가 먼저 실행되어야 등록할 수 있습니다');
  assert.ok(fs.existsSync(path.join(ROOT, 'public/admin/doi-autofill.js')));
  assert.equal(collection('publications').identifier_field, 'doi');
});

test('관리 화면: 이미 같은 DOI로 저장한 논문이 있으면 저장을 막는다 (unique)', () => {
  assert.equal(field('publications', 'doi').unique, true);
});
