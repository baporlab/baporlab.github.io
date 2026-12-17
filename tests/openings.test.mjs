// 기능: 모집 공고(Join us 페이지) — 모집 중·마감·상시·비공개·공고 없음이 화면에 맞게 나오는지
// 시험용 공고를 넣은 임시 복사본을 빌드해 확인합니다. 실제 src/content에는 시험용 공고를 두지 않습니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { schemas } from '../src/content.schemas.ts';
import { closeExpired } from '../src/lib/auto-close.mjs';
import { DEFAULT_POSITION, OPENING_POSITIONS, isClosed, todayInKorea } from '../src/lib/rules.mjs';
import { buildSite, removeSite, tags, textOf } from './helpers.mjs';

const D = 'src/content/openings';
const today = todayInKorea();
const post = (fields, body = '') => `---\n${Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n${body}\n`;

let site;
let empty;
before(() => {
  site = buildSite({
    [D]: null, // 실제 공고가 있더라도 시험에는 섞이지 않게 비우고 시작합니다.
    [`${D}/a-open.md`]: post({ title: 'ZZ 모집 중 공고', position: 'graduate', deadline: '2099-12-31', apply: "'이력서를 zz-apply@example.com 으로\n\n  둘째 줄'", published: true }, '본문의 **굵은 글씨**\n\n- 항목 하나'),
    // 시간대가 붙은 날짜를 손으로 적은 경우: 적힌 날짜(2098-01-01)를 그대로 마감일로 봅니다.
    [`${D}/b-soon.md`]: post({ title: 'ZZ 곧 마감 공고', position: 'postdoc', deadline: '2098-01-01T00:00:00+09:00' }),
    [`${D}/c-today.md`]: post({ title: 'ZZ 오늘 마감 공고', position: 'intern', deadline: today }),
    [`${D}/d-always.md`]: post({ title: 'ZZ 상시 공고', position: 'researcher', deadline: "''", apply: "''" }),
    [`${D}/e-closed-old.md`]: post({ title: 'ZZ 오래전 마감 공고', deadline: '2000-01-01' }),
    [`${D}/f-closed-new.md`]: post({ title: 'ZZ 최근 마감 공고', deadline: '2001-01-01' }),
    [`${D}/g-hidden.md`]: post({ title: 'ZZ 숨긴 공고', deadline: '2099-01-01', published: false }, '숨긴 공고의 본문'),
    [`${D}/h-minimal.md`]: post({ title: 'ZZ 제목만 있는 공고' }),
  });
  empty = buildSite({ [D]: null });
});
after(() => {
  if (site) removeSite(site.root);
  if (empty) removeSite(empty.root);
});

// 공고 내용 안에도 목록(<ul>)이 있을 수 있어, 묶음의 끝은 그 뒤에 오는 요소로 찾습니다.
const section = (html, attr) => {
  const from = html.indexOf(`<ul class="opening-list" ${attr}>`);
  const end = attr === 'data-open-list' ? '<p class="opening-empty"' : '</details>';
  return html.slice(from, html.indexOf(end, from));
};
const titles = (html) => [...html.matchAll(/<h3 class="opening-title">([\s\S]*?)<\/h3>/g)].map((m) => textOf(m[1]));
const item = (html, title) => {
  const at = html.indexOf(title);
  const from = html.lastIndexOf('<li class="opening"', at);
  const next = html.indexOf('<li class="opening"', at);
  return html.slice(from, next === -1 ? html.indexOf('</section>', at) : next);
};

// ───────── 규칙 ─────────

test('마감 판정: 마감일 당일까지는 모집 중이고 다음 날부터 마감이다. 마감일이 없으면 늘 모집 중이다', () => {
  assert.equal(isClosed('2026-12-31', '2026-12-30'), false);
  assert.equal(isClosed('2026-12-31', '2026-12-31'), false);
  assert.equal(isClosed('2026-12-31', '2027-01-01'), true);
  for (const none of [undefined, null, '']) assert.equal(isClosed(none, '2099-01-01'), false);
});

test('마감 판정: 오늘 날짜는 방문자가 어디에 있든 한국 시간으로 따진다', () => {
  // 한국 시간 12월 31일 23:59:59 = 세계 표준시 14:59:59, 1초 뒤가 한국의 1월 1일
  assert.equal(todayInKorea(new Date('2026-12-31T14:59:59Z')), '2026-12-31');
  assert.equal(todayInKorea(new Date('2026-12-31T15:00:00Z')), '2027-01-01');
  assert.equal(todayInKorea(new Date('2026-03-01T00:00:00Z')), '2026-03-01');
  assert.match(todayInKorea(), /^\d{4}-\d{2}-\d{2}$/);
});

test('내용 틀: 제목만 있어도 통과하고, 분야는 기타·공개로 채워진다', () => {
  const o = schemas.openings.parse({ title: '공고' });
  assert.equal(o.position, DEFAULT_POSITION);
  assert.equal(o.published, true);
  assert.equal(o.deadline, undefined);
  assert.equal(schemas.openings.safeParse({ position: 'intern' }).success, false, '제목이 없으면 막습니다');
  assert.equal(schemas.openings.safeParse({ title: '공고', position: 'professor' }).success, false, '목록에 없는 분야는 막습니다');
  for (const key of Object.keys(OPENING_POSITIONS)) assert.ok(schemas.openings.safeParse({ title: '공고', position: key }).success, key);
});

// ───────── 화면 ─────────

test('모집 중: 마감 전 공고, 오늘 마감 공고, 상시 공고, 제목만 있는 공고가 "모집 중인 공고"에 나온다', () => {
  const open = titles(section(site.page('/vacancies/'), 'data-open-list'));
  assert.deepEqual([...open].sort(), ['ZZ 곧 마감 공고', 'ZZ 모집 중 공고', 'ZZ 상시 공고', 'ZZ 오늘 마감 공고', 'ZZ 제목만 있는 공고']);
});

test('모집 중: 마감이 가까운 공고가 위에, 상시 모집은 그 아래에 나온다', () => {
  const open = titles(section(site.page('/vacancies/'), 'data-open-list'));
  assert.deepEqual(open.slice(0, 3), ['ZZ 오늘 마감 공고', 'ZZ 곧 마감 공고', 'ZZ 모집 중 공고']);
  assert.deepEqual(open.slice(3).sort(), ['ZZ 상시 공고', 'ZZ 제목만 있는 공고']);
});

test('모집 중: 분야·마감일·내용·지원 방법이 공고에 나온다', () => {
  const html = item(site.page('/vacancies/'), 'ZZ 모집 중 공고');
  const text = textOf(html);
  assert.ok(text.includes(OPENING_POSITIONS.graduate));
  assert.match(html, /마감일 <time datetime="2099-12-31">2099\.12\.31<\/time>/);
  assert.match(html, /data-deadline="2099-12-31"/, '브라우저가 마감 여부를 다시 따질 때 읽는 값');
  assert.match(html, /본문의 <strong>굵은 글씨<\/strong>/);
  assert.match(html, /<li>항목 하나<\/li>/);
  assert.ok(text.includes('이력서를 zz-apply@example.com 으로'));
  assert.ok(text.includes('둘째 줄'));
});

test('마감일: 시간대가 붙은 날짜를 적어도 적힌 날짜 그대로 마감일이 된다 (하루 밀리지 않음)', () => {
  assert.match(item(site.page('/vacancies/'), 'ZZ 곧 마감 공고'), /data-deadline="2098-01-01"/);
});

test('상시: 마감일을 비운 공고는 "상시 모집"으로 나오고, 지원 방법을 비우면 사이트 대표 이메일을 안내한다', () => {
  const html = item(site.page('/vacancies/'), 'ZZ 상시 공고');
  assert.ok(textOf(html).includes('상시 모집'));
  assert.doesNotMatch(html, /data-deadline=/);
  const mail = tags(html, 'a').map((a) => a.href).find((h) => h.startsWith('mailto:'));
  assert.ok(mail, '대표 이메일 링크가 없습니다');
  assert.ok(tags(site.page('/'), 'a').some((a) => a.href === mail), '사이트 아래쪽 연락처와 같은 이메일이어야 합니다');
});

test('마감: 마감일이 지난 공고는 접어 둔 "마감된 공고"에 최근 마감 순으로 나온다', () => {
  const html = site.page('/vacancies/');
  assert.deepEqual(titles(section(html, 'data-closed-list')), ['ZZ 최근 마감 공고', 'ZZ 오래전 마감 공고']);
  const box = html.match(/<details class="openings-closed"[^>]*>/)[0];
  assert.doesNotMatch(box, /\bhidden\b/, '마감 공고가 있으면 묶음이 보여야 합니다');
  assert.doesNotMatch(box, /\bopen\b/, '처음에는 접혀 있어야 합니다');
  assert.match(html, /<summary>마감된 공고 \(<span data-closed-count>2<\/span>\)<\/summary>/);
  assert.match(html.match(/<p class="opening-empty"[^>]*>/)[0], /\bhidden\b/, '모집 중 공고가 있으면 "공고 없음" 안내를 숨깁니다');
});

test('비공개: 공개를 끈 공고는 페이지 어디에도 나오지 않는다', () => {
  for (const url of ['/vacancies/', '/', '/news/']) {
    assert.ok(!site.page(url).includes('ZZ 숨긴 공고'), url);
    assert.ok(!site.page(url).includes('숨긴 공고의 본문'), url);
  }
});

test('공고 없음: 문의 안내와 대표 이메일이 나오고, 마감 묶음은 숨긴다. 빌드 경고도 없다', () => {
  const html = empty.page('/vacancies/');
  assert.deepEqual(titles(html), []);
  assert.doesNotMatch(html.match(/<p class="opening-empty"[^>]*>/)[0], /\bhidden\b/);
  assert.ok(textOf(html).includes('지금 모집 중인 공고가 없습니다'));
  assert.match(html.match(/<details class="openings-closed"[^>]*>/)[0], /\bhidden\b/);
  assert.ok(tags(html, 'a').some((a) => a.href.startsWith('mailto:')));
  assert.doesNotMatch(empty.log, /\[WARN\]|\[ERROR\]/, '공고가 하나도 없는 것은 흔한 일이라 경고가 나오면 안 됩니다');
});

test('기존 글: Join us 맨 위 안내 글과 주소(/vacancies/)가 그대로다', () => {
  for (const s of [site, empty]) {
    assert.ok(fs.existsSync(path.join(s.dist, 'vacancies/index.html')));
    assert.match(s.page('/vacancies/'), /<h1[^>]*>Join us<\/h1>\s*<div class="prose"[^>]*>/);
  }
});

// ───────── 자동 마감 (브라우저에서 도는 부분) ─────────
// 사이트는 내용을 저장할 때만 새로 만들어지므로, 마감일이 지난 뒤에도 "모집 중"에 남지 않게 브라우저에서 다시 나눕니다.
// 브라우저 없이 시험하려고, 페이지의 목록을 흉내 낸 작은 가짜 화면을 씁니다.

function fakePage({ open, closed }) {
  const list = (items) => {
    const self = {
      children: [],
      prepend(el) {
        el.parent.children.splice(el.parent.children.indexOf(el), 1);
        el.parent = self;
        self.children.unshift(el);
      },
    };
    self.children = items.map(([title, deadline]) => ({ title, dataset: deadline ? { deadline } : {}, parent: self }));
    return self;
  };
  const parts = {
    '[data-open-list]': list(open),
    '[data-closed-list]': list(closed),
    '[data-closed]': { hidden: closed.length === 0 },
    '[data-closed-count]': { textContent: String(closed.length) },
    '[data-open-empty]': { hidden: open.length > 0 },
  };
  const names = (sel) => parts[sel].children.map((c) => c.title);
  return {
    root: { querySelector: (sel) => parts[sel] ?? null },
    state: () => ({ open: names('[data-open-list]'), closed: names('[data-closed-list]'), count: parts['[data-closed-count]'].textContent, closedBoxHidden: parts['[data-closed]'].hidden, emptyHidden: parts['[data-open-empty]'].hidden }),
  };
}
// 빌드한 날(12월 1일)에는 모두 모집 중이던 화면
const built = () => fakePage({ open: [['가', '2026-12-10'], ['나', '2026-12-20'], ['상시', undefined]], closed: [['옛 공고', '2026-01-01']] });

test('자동 마감: 마감일 당일에 방문하면 그대로 모집 중이다', () => {
  const page = built();
  closeExpired(page.root, '2026-12-10');
  assert.deepEqual(page.state(), { open: ['가', '나', '상시'], closed: ['옛 공고'], count: '1', closedBoxHidden: false, emptyHidden: true });
});

test('자동 마감: 마감일 다음 날 방문하면 그 공고가 "마감된 공고" 맨 위로 내려가고 개수가 바뀐다', () => {
  const page = built();
  closeExpired(page.root, '2026-12-11');
  assert.deepEqual(page.state(), { open: ['나', '상시'], closed: ['가', '옛 공고'], count: '2', closedBoxHidden: false, emptyHidden: true });
});

test('자동 마감: 여러 공고가 지났으면 최근에 마감한 공고가 위에 오고, 상시 모집은 남는다', () => {
  const page = built();
  closeExpired(page.root, '2027-03-01');
  assert.deepEqual(page.state(), { open: ['상시'], closed: ['나', '가', '옛 공고'], count: '3', closedBoxHidden: false, emptyHidden: true });
});

test('자동 마감: 모집 중인 공고가 모두 지나면 "공고 없음" 안내가 나타나고 마감 묶음이 보인다', () => {
  const page = fakePage({ open: [['가', '2026-12-10']], closed: [] });
  assert.equal(page.state().closedBoxHidden, true);
  closeExpired(page.root, '2026-12-11');
  assert.deepEqual(page.state(), { open: [], closed: ['가'], count: '1', closedBoxHidden: false, emptyHidden: false });
});

test('자동 마감: 날짜를 주지 않으면 한국 시간의 오늘을 쓴다', () => {
  const page = fakePage({ open: [['어제 마감', todayInKorea(new Date(Date.now() - 86400000))], ['오늘 마감', today]], closed: [] });
  closeExpired(page.root);
  assert.deepEqual(page.state().open, ['오늘 마감']);
  assert.deepEqual(page.state().closed, ['어제 마감']);
});

test('자동 마감: Join us 페이지에만 이 스크립트가 실리고, 스크립트가 찾는 표시가 페이지에 모두 있다', () => {
  const html = site.page('/vacancies/');
  const inline = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  const srcs = tags(html, 'script').map((s) => s.src).filter(Boolean);
  const code = inline + srcs.map((src) => fs.readFileSync(path.join(site.dist, src), 'utf8')).join('\n');
  assert.match(code, /Asia\/Seoul/, '한국 시간으로 오늘 날짜를 구하는 코드가 실려야 합니다');
  // 스크립트(src/lib/auto-close.mjs)가 찾는 표시가 페이지에 없으면 아무 일도 하지 않고 조용히 끝납니다.
  const source = fs.readFileSync(new URL('../src/lib/auto-close.mjs', import.meta.url), 'utf8');
  const marks = [...source.matchAll(/querySelector\('\[(data-[\w-]+)\]'\)/g)].map((m) => m[1]);
  assert.equal(marks.length, 5);
  for (const mark of ['data-openings', ...marks]) assert.match(html, new RegExp(`<[^>]+\\s${mark}[\\s>=]`), `페이지에 ${mark} 표시가 없습니다`);
  assert.match(code, /data-openings/);
  assert.ok(!site.page('/').includes('Asia/Seoul'), '다른 페이지에는 싣지 않습니다');
});
