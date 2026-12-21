// 기능: 공고 예약 게시(게시 시작일) — 시작일 전 공고는 빌드 결과 어디에도 없고, 시작일이 지나면 예약 실행이 다시 빌드해 보이게 한다.
// 게시일 표시(게시 시작일, 없으면 파일 이름 앞 날짜)도 함께 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { isScheduled, parsePublishAt, postedDate } from '../src/lib/rules.mjs';
import { needsBuild, scheduledOpenings } from '../scripts/scheduled-openings.mjs';
import { ROOT, buildSite, removeSite, runNode, textOf } from './helpers.mjs';

const D = 'src/content/openings';
const post = (fields, body = '본문') => `---\n${Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n${body}\n`;

test('게시 시작일 읽기: 시간대가 없으면 한국 시간, 있으면 그대로, 날짜만 있으면 그날 0시(한국)', () => {
  assert.equal(parsePublishAt('2027-01-05T09:00+09:00').toISOString(), '2027-01-05T00:00:00.000Z');
  assert.equal(parsePublishAt('2027-01-05T09:00').toISOString(), '2027-01-05T00:00:00.000Z');
  assert.equal(parsePublishAt('2027-01-05 09:00:30').toISOString(), '2027-01-05T00:00:30.000Z');
  assert.equal(parsePublishAt('2027-01-05T00:00:00Z').toISOString(), '2027-01-05T00:00:00.000Z');
  assert.equal(parsePublishAt('2027-01-05T09:00+0900').toISOString(), '2027-01-05T00:00:00.000Z');
  assert.equal(parsePublishAt('2027-01-05').toISOString(), '2027-01-04T15:00:00.000Z');
  assert.equal(parsePublishAt(new Date('2027-01-05T00:00:00Z')).toISOString(), '2027-01-05T00:00:00.000Z');
  for (const v of [undefined, null, '']) assert.equal(parsePublishAt(v), undefined);
  for (const v of ['다음 주', '2027-02-30T09:00', '2027-13-01', '2027-01-05T24:00', '2027-01-05T09:60', 'x2027-01-05']) assert.equal(parsePublishAt(v), null, v);
});

test('예약 상태: 시작 시각 전까지만 예약이고, 그 시각부터 보인다', () => {
  const at = parsePublishAt('2027-01-05T09:00');
  assert.equal(isScheduled(at, new Date('2027-01-05T08:59:59+09:00')), true);
  assert.equal(isScheduled(at, new Date('2027-01-05T09:00:00+09:00')), false);
  assert.equal(isScheduled(undefined, new Date()), false);
  assert.equal(isScheduled(null, new Date()), false);
});

test('게시일: 게시 시작일의 한국 날짜, 없으면 파일 이름 앞 날짜, 둘 다 없으면 없음', () => {
  assert.equal(postedDate(parsePublishAt('2027-01-05T00:30+09:00'), '2026-12-21-abc'), '2027-01-05');
  assert.equal(postedDate(parsePublishAt('2027-01-04T23:30Z'), 'x'), '2027-01-05', 'UTC 밤은 한국 다음 날');
  assert.equal(postedDate(undefined, '2026-12-21-3e46d964db5a'), '2026-12-21');
  assert.equal(postedDate(undefined, 'test-intern-closed'), undefined);
  assert.equal(postedDate(undefined, '2026-02-30-abc'), undefined);
  assert.equal(postedDate(undefined, '20261221-abc'), undefined);
});

// ───────── 예약 실행 판단 (scripts/scheduled-openings.mjs) ─────────

const NOW = new Date('2027-01-05T10:00:00+09:00');
const FILES = {
  'past.md': post({ title: 'a', publish_at: '2027-01-05T09:00+09:00' }),
  'quoted.md': post({ title: 'b', publish_at: "'2027-01-04 09:00'", published: true }),
  'future.md': post({ title: 'c', publish_at: '2027-01-06T09:00+09:00' }),
  'now.md': post({ title: 'd' }),
  'hidden.md': post({ title: 'e', publish_at: '2027-01-01T09:00', published: false }),
  'trial-dev.md': post({ title: 'f', publish_at: '2027-01-01T09:00' }),
  'notes.txt': 'publish_at: 2027-01-01',
};

test('예약 실행 판단: 게시 시작일이 있는 공개 공고만 보고, 지난 것(due)과 예약을 나눈다', () => {
  const items = scheduledOpenings(FILES, NOW);
  assert.deepEqual(items.map((o) => [o.id, o.due]), [['quoted', true], ['past', true], ['future', false]]);
});

test('예약 실행 판단: 지난 공고가 실제 사이트(sitemap)에 없을 때만, 또는 sitemap을 못 읽으면 다시 빌드한다', () => {
  const items = scheduledOpenings(FILES, NOW);
  const site = (...ids) => ids.map((id) => `<loc>https://baporlab.github.io/vacancies/${id}/</loc>`).join('');
  assert.deepEqual(needsBuild(items, site('quoted', 'past')), { build: false, missing: [] });
  assert.deepEqual(needsBuild(items, site('quoted')), { build: true, missing: ['past'] });
  assert.deepEqual(needsBuild(items, null), { build: true, missing: ['quoted', 'past'] });
  // 지난 공고가 없으면 sitemap을 볼 필요도 없음
  assert.deepEqual(needsBuild(scheduledOpenings({ 'future.md': FILES['future.md'] }, NOW), null), { build: false, missing: [] });
});

test('예약 실행 판단: 설치(npm ci) 없이 돌고, 할 일이 없으면 build=false를 남긴다', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts/scheduled-openings.mjs'), 'utf8');
  const imports = [...src.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
  assert.ok(imports.every((m) => m.startsWith('node:') || m.startsWith('../src/lib/')), `바깥 패키지를 씀: ${imports}`);
  for (const m of imports.filter((x) => x.startsWith('../src/lib/'))) {
    const lib = fs.readFileSync(path.join(ROOT, 'scripts', m), 'utf8');
    assert.ok([...lib.matchAll(/^import .* from '([^']+)';$/gm)].every((x) => x[1].startsWith('node:') || x[1].startsWith('./')), `${m}가 바깥 패키지를 씀`);
  }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sched-'));
  try {
    fs.mkdirSync(path.join(root, D), { recursive: true });
    fs.writeFileSync(path.join(root, D, 'later.md'), post({ title: 'x', publish_at: '2999-01-01T09:00' }));
    const out = path.join(root, 'out.txt');
    const r = runNode([path.join(ROOT, 'scripts/scheduled-openings.mjs')], root, { GITHUB_OUTPUT: out });
    assert.equal(r.code, 0, r.err);
    assert.equal(fs.readFileSync(out, 'utf8'), 'build=false\n');
    assert.match(r.out, /예약 {2}2999-01-01 09:00 {2}later/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ───────── 빌드 결과 ─────────

let site;
before(() => {
  site = buildSite({
    [D]: null,
    [`${D}/2026-12-01-sched.md`]: post({ title: 'ZZ 예약 공고', publish_at: '2999-01-01T09:00+09:00', deadline: '2999-12-31' }, '예약 공고의 본문'),
    [`${D}/2026-12-02-past.md`]: post({ title: 'ZZ 시작일 지난 공고', publish_at: '2026-12-10T09:00+09:00', deadline: '2099-12-31' }),
    [`${D}/2026-12-03-plain.md`]: post({ title: 'ZZ 바로 게시 공고', publish_at: "''" }),
    [`${D}/no-date.md`]: post({ title: 'ZZ 날짜 없는 이름 공고' }),
  });
});
after(() => {
  if (site) removeSite(site.root);
});

test('빌드: 게시 시작일 전 공고는 목록·상세·sitemap·다른 페이지 어디에도 없다', () => {
  assert.ok(!fs.existsSync(path.join(site.dist, 'vacancies/2026-12-01-sched')));
  for (const file of fs.readdirSync(site.dist, { recursive: true }).filter((f) => /\.(html|xml|txt|json)$/.test(f))) {
    const text = fs.readFileSync(path.join(site.dist, file), 'utf8');
    assert.ok(!text.includes('ZZ 예약 공고') && !text.includes('2026-12-01-sched') && !text.includes('예약 공고의 본문'), `${file}에 예약 공고가 있습니다`);
  }
});

test('빌드: 게시 시작일이 지난 공고와 시작일을 비운 공고는 보이고, 게시일이 나온다', () => {
  const list = site.page('/vacancies/');
  const card = (title) => list.slice(list.lastIndexOf('<li class="opening"', list.indexOf(title)), list.indexOf('</li>', list.indexOf(title)));
  assert.match(card('ZZ 시작일 지난 공고'), /게시일 <time datetime="2026-12-10">2026\.12\.10<\/time>/);
  assert.match(card('ZZ 바로 게시 공고'), /게시일 <time datetime="2026-12-03">2026\.12\.03<\/time>/, '시작일이 없으면 파일 이름의 날짜');
  assert.doesNotMatch(card('ZZ 날짜 없는 이름 공고'), /게시일/);
  const detail = site.page('/vacancies/2026-12-02-past/');
  assert.match(detail, /게시일 <time datetime="2026-12-10">2026\.12\.10<\/time>/);
  assert.ok(textOf(detail).indexOf('게시일') < textOf(detail).indexOf('마감일'), '게시일 → 마감일 순');
  assert.ok(fs.readFileSync(path.join(site.dist, 'sitemap.xml'), 'utf8').includes('/vacancies/2026-12-02-past/'));
});
