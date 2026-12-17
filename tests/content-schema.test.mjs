// 기능: 내용 틀(src/content.schemas.ts) — 내용 파일이 어떤 모양이어야 하는지
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { schemas } from '../src/content.schemas.ts';
import { CATEGORY_LABEL, DEFAULT_CATEGORY } from '../src/lib/rules.mjs';
import { readContent } from './helpers.mjs';

// 실제 내용 폴더 → 틀. 설정은 파일마다 틀이 다릅니다.
const folders = { publications: 'publications', news: 'news', members: 'members', research: 'research' };

test('실제 내용 파일이 모두 틀을 통과한다', () => {
  for (const [dir, name] of Object.entries(folders)) {
    const entries = readContent(dir);
    assert.ok(entries.length > 0, `${dir} 폴더가 비어 있습니다`);
    for (const e of entries) {
      const r = schemas[name].safeParse(e.data);
      assert.ok(r.success, `${e.file}: ${r.error?.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
    }
  }
  for (const e of readContent('settings')) {
    const name = e.file.replace(/^settings\/|\.ya?ml$/g, '');
    assert.ok(schemas[name], `${e.file}에 맞는 틀이 없습니다`);
    assert.ok(schemas[name].safeParse(e.data).success, e.file);
  }
});

test('논문: DOI만 있어도 통과하고, 나머지는 빈 값으로 채워진다', () => {
  const p = schemas.publications.parse({ doi: '10.1234/a' });
  assert.deepEqual(p.authors, []);
  assert.equal(p.news, false);
  assert.equal(p.title, undefined);
  assert.equal(schemas.publications.safeParse({ title: 'DOI 없음' }).success, false);
});

test('논문: 날짜는 YYYY-MM-DD 글자를 날짜로 바꿔 읽는다', () => {
  const p = schemas.publications.parse({ doi: '10.1234/a', date: '2026-03-09' });
  assert.equal(p.date.toISOString().slice(0, 10), '2026-03-09');
});

test('뉴스: 제목과 날짜가 꼭 있어야 하고, 분류를 비우면 기본 분류가 된다', () => {
  assert.equal(schemas.news.parse({ title: '소식', date: '2026-01-01' }).category, DEFAULT_CATEGORY);
  assert.equal(schemas.news.safeParse({ date: '2026-01-01' }).success, false);
  assert.equal(schemas.news.safeParse({ title: '소식' }).success, false);
});

test('뉴스: 목록에 없는 분류는 막고, 목록에 있는 분류는 모두 받는다', () => {
  assert.equal(schemas.news.safeParse({ title: '소식', date: '2026-01-01', category: 'party' }).success, false);
  for (const c of Object.keys(CATEGORY_LABEL)) {
    assert.equal(schemas.news.safeParse({ title: '소식', date: '2026-01-01', category: c }).success, true, c);
  }
});

test('구성원: 이름과 구분이 꼭 있어야 하고, 목록에 없는 구분은 막는다', () => {
  assert.equal(schemas.members.safeParse({ name: '김', group: 'researcher' }).success, true);
  assert.equal(schemas.members.safeParse({ group: 'researcher' }).success, false);
  assert.equal(schemas.members.safeParse({ name: '김', group: 'visitor' }).success, false);
});

test('연구 이미지: 이미지가 꼭 있어야 한다', () => {
  assert.equal(schemas.research.safeParse({ image: '/images/research/r.png' }).success, true);
  assert.equal(schemas.research.safeParse({ title: '설명만' }).success, false);
});

test('설정: 홈 화면과 연락처는 칸을 비워도 사이트가 만들어진다', () => {
  assert.equal(schemas.home.safeParse({}).success, true);
  assert.equal(schemas.site.safeParse({}).success, true);
});

test('비워 둔 칸: 빈 글자와 빈 값(null)은 안 적은 것으로 읽는다', () => {
  const p = schemas.publications.parse({ doi: '10.1234/a', title: '', authors: null, journal: '', date: '', news_title: null });
  assert.equal(p.title, undefined);
  assert.equal(p.date, undefined, '날짜를 비운 논문이 1970년이나 오류가 되면 안 됩니다');
  assert.deepEqual(p.authors, []);
  assert.equal(schemas.members.parse({ name: '김', group: 'staff', role: null, photo: '', email: '' }).role, '');
  assert.equal(schemas.news.parse({ title: '소식', date: '2026-01-01', category: '', link: '' }).link, undefined);
});

test('비워 둔 칸: 꼭 필요한 칸을 비우면 여전히 막는다', () => {
  assert.equal(schemas.news.safeParse({ title: '', date: '2026-01-01' }).success, false);
  assert.equal(schemas.news.safeParse({ title: '소식', date: '' }).success, false);
  assert.equal(schemas.publications.safeParse({ doi: '' }).success, false);
});
