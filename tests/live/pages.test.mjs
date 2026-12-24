// 기능: 지금 실제 내용으로 만든 사이트 — 내용 파일에 적은 것이 화면에 나오는지, 링크와 이미지가 깨지지 않았는지
// 개수나 문구를 여기에 적어 두지 않고 src/content의 파일에서 읽어 비교합니다. 내용이 늘어도 고칠 필요가 없습니다.
// 내용이 맞게 적혔는지(주소 모양 등)는 여기서 따지지 않습니다. 그것은 scripts/check-content.mjs의 일입니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { marked } from 'marked';
import sharp from 'sharp';
import { schemas } from '../../src/content.schemas.ts';
import { CATEGORY_LABEL, HOME_NEWS_COUNT, MEMBER_GROUPS, OPTIMIZABLE_IMAGE, doiUrl, imageFile, isScheduled, parsePublishAt, sortMembers, sortResearch, uniqueByDoi } from '../../src/lib/rules.mjs';
import { keepContent } from '../../src/lib/dev-content.mjs';
import { ROOT, buildSite, pageFile, readContent, removeSite, squash, tags, textOf } from '../helpers.mjs';

const PAGES = ['/', '/team/', '/research/', '/publications/', '/news/', '/vacancies/'];

let site;
before(() => {
  site = buildSite();
});
after(() => site && removeSite(site.root));

// 내용 파일을 사이트와 같은 틀로 읽습니다(비운 칸의 기본값도 같아집니다).
const load = (dir) => readContent(dir).map((e) => ({ ...schemas[dir].parse(e.data), body: e.body }));
const settings = Object.fromEntries(
  readContent('settings').map((e) => {
    const name = e.file.replace(/^settings\/|\.ya?ml$/g, '');
    return [name, schemas[name].parse(e.data)];
  }),
);
// 같은 DOI가 두 파일에 있으면 사이트처럼 하나만 셉니다(src/lib/data.ts, 파일 이름 순으로 앞의 것·제목 있는 것).
const publications = uniqueByDoi(
  readContent('publications')
    .sort((a, b) => a.file.localeCompare(b.file))
    .map((e) => schemas.publications.parse(e.data)),
);
const news = load('news');
// 구성원은 파일 이름이 id입니다(사이트의 순서 목록 settings/team.yml이 이 이름을 씀).
// 퇴사로 표시한 사람은 사이트에 나오지 않으므로 뺍니다.
const members = readContent('members')
  .map((e) => ({ ...schemas.members.parse(e.data), id: e.file.replace(/^members\/|\.ya?ml$/g, '') }))
  .filter((m) => !m.left);
const teamOrder = settings.team?.order ?? [];
// 연구 이미지도 파일 이름이 id입니다(사이트의 순서 목록 settings/research_order.yml이 이 이름을 씀).
const research = readContent('research').map((e) => ({ ...schemas.research.parse(e.data), id: e.file.replace(/^research\/|\.ya?ml$/g, '') }));
const researchOrder = settings.research_order?.order ?? [];
const day = (d) => d.toISOString().slice(0, 10);
/** 꾸밈 글(마크다운)이 화면에 보일 때의 글자 */
const plain = (text) => textOf(marked.parse(text, { async: false }));
/** 작은 파일로 만들어져야 하는 이미지인가 (src/assets/images에 있고, 줄일 수 있는 형식) */
const optimizable = (url) => OPTIMIZABLE_IMAGE.test(url ?? '') && fs.existsSync(path.join(ROOT, imageFile(url) ?? '-'));
const srcsetWidths = (img) => (img.srcset ?? '').split(',').map((s) => Number(s.trim().split(' ')[1]?.replace('w', ''))).filter(Boolean);

// 담당자가 내용에 직접 적은 주소(뉴스의 관련 링크, 본문 속 링크 등)는 여기서 따지지 않습니다.
const contentText = ['publications', 'news', 'members', 'research', 'settings', 'openings']
  .filter((dir) => fs.existsSync(path.join(ROOT, 'src/content', dir)))
  .flatMap((dir) => fs.readdirSync(path.join(ROOT, 'src/content', dir)).filter(keepContent).map((f) => fs.readFileSync(path.join(ROOT, 'src/content', dir, f), 'utf8')))
  .join('\n');
const fromContent = (url) => contentText.includes(url);

/** 뉴스 목록 = 직접 쓴 뉴스 + "홈 뉴스에 표시"를 켠 논문, 최신순 */
const feed = [
  ...news.map((n) => ({ date: day(n.date), title: n.title })),
  ...publications.filter((p) => p.news && p.date && p.title).map((p) => ({ date: day(p.date), title: p.news_title || p.title })),
].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

test('모든 페이지가 만들어진다', () => {
  for (const url of [...PAGES, '/404.html', '/admin/', '/allnews.html']) assert.ok(pageFile(site.dist, url), `${url} 페이지가 없습니다`);
});

test('모든 페이지에 제목, 설명, 메뉴, 연락처가 있다', () => {
  for (const url of PAGES) {
    const html = site.page(url);
    assert.match(html, /<html lang="ko">/, url);
    assert.match(html, /<title>[^<]+<\/title>/, url);
    assert.ok(tags(html, 'meta').some((m) => m.name === 'description' && m.content), `${url}: 설명(description)이 없습니다`);
    const links = tags(html, 'a').map((a) => a.href);
    for (const target of PAGES) assert.ok(links.includes(target), `${url}: 메뉴에 ${target} 링크가 없습니다`);
    if (settings.site.address) assert.ok(textOf(html).includes(squash(settings.site.address)), `${url}: 주소가 없습니다`);
    if (settings.site.email) assert.ok(links.includes(`mailto:${settings.site.email}`), `${url}: 대표 이메일 링크가 없습니다`);
  }
});

test('메뉴: 지금 보고 있는 페이지만 강조된다', () => {
  for (const url of PAGES) {
    const active = tags(site.page(url), 'a').filter((a) => (a.class ?? '').split(' ').includes('active')).map((a) => a.href);
    assert.deepEqual(active, [url]);
  }
});

test('홈: 연구실 이름, 한 줄 소개, 소개글이 나온다', () => {
  const text = textOf(site.page('/'));
  const { headline, subheadline, intro } = settings.home;
  if (headline) assert.ok(text.includes(squash(headline)), '홈에 연구실 이름이 없습니다');
  if (subheadline) assert.ok(text.includes(squash(subheadline)), '홈에 한 줄 소개가 없습니다');
  if (intro) assert.ok(text.includes(plain(intro)), '홈에 소개글이 없습니다');
});

test('홈: 슬라이드 사진이 설정한 만큼 나오고, 첫 장만 먼저 내려받는다', () => {
  const slides = settings.home.slides ?? [];
  const imgs = tags(site.page('/'), 'img').filter((i) => /^연구실 사진 \d+$/.test(i.alt));
  assert.equal(imgs.length, slides.length);
  imgs.forEach((img, i) => {
    assert.equal(img.loading, i === 0 ? 'eager' : 'lazy', `슬라이드 ${i + 1}`);
    if (!optimizable(slides[i].image)) return;
    assert.equal(img.fetchpriority, i === 0 ? 'high' : undefined, `슬라이드 ${i + 1}`);
    assert.ok(img.srcset && img.width && img.height, `슬라이드 ${i + 1}: 크기별 파일이나 width·height가 없습니다`);
  });
});

test('홈: 최신 소식이 정해진 개수만큼 최신순으로 나온다', () => {
  const html = site.page('/');
  const box = html.slice(html.indexOf('class="news-box"'));
  const titles = [...box.matchAll(/<div class="news-title"[^>]*>([\s\S]*?)<\/div>/g)].map((m) => textOf(m[1]));
  const expected = feed.slice(0, HOME_NEWS_COUNT);
  assert.equal(titles.length, expected.length);
  const dates = [...box.matchAll(/<time datetime="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(dates, expected.map((n) => n.date));
  // 날짜가 같은 소식끼리는 순서가 정해져 있지 않으므로, "나올 수 있는 제목"인지만 확인합니다.
  const cutoff = expected.at(-1)?.date;
  const allowed = feed.filter((n) => n.date >= cutoff).map((n) => squash(n.title));
  for (const t of titles) assert.ok(allowed.includes(t), `홈 소식에 뜻밖의 제목: ${t}`);
});

test('논문: 제목이 있는 논문이 모두 나오고, 개수 표시와 DOI 링크가 맞다', () => {
  const html = site.page('/publications/');
  const text = textOf(html);
  const shown = publications.filter((p) => p.title);
  assert.equal(Number(html.match(/class="pub-count">\((\d+)\)/)?.[1] ?? 0), shown.length);
  assert.equal([...html.matchAll(/<li class="pub"[ >]/g)].length, shown.length);
  const links = tags(html, 'a').map((a) => a.href);
  for (const p of shown) {
    assert.ok(text.includes(squash(p.title)), `논문 제목이 없습니다: ${p.title}`);
    assert.ok(links.includes(doiUrl(p.doi)), `DOI 링크가 없습니다: ${p.doi}`);
    for (const a of p.authors) assert.ok(text.includes(squash(a)), `저자가 없습니다: ${a} (${p.doi})`);
    if (p.journal) assert.ok(text.includes(squash(p.journal)), `저널이 없습니다: ${p.journal}`);
  }
});

test('논문: 연도별로 묶이고, 위쪽 연도 버튼이 그 연도 제목으로 이동한다', () => {
  const html = site.page('/publications/');
  const dated = publications.filter((p) => p.title && p.date);
  const years = [...new Set(dated.map((p) => p.date.getUTCFullYear()))].sort((a, b) => b - a);
  const headings = [...html.matchAll(/<h2 id="y(\d+)"/g)].map((m) => Number(m[1])).filter(Boolean);
  assert.deepEqual(headings, years);
  for (const y of years) {
    assert.ok(tags(html, 'a').some((a) => a.href === `#y${y}`), `${y}년 버튼이 없습니다`);
    const section = html.slice(html.indexOf(`id="y${y}"`), html.indexOf('</section>', html.indexOf(`id="y${y}"`)));
    assert.equal([...section.matchAll(/<li class="pub"[ >]/g)].length, dated.filter((p) => p.date.getUTCFullYear() === y).length, `${y}년 논문 수`);
  }
});

test('뉴스: 직접 쓴 뉴스와 "홈 뉴스에 표시"를 켠 논문이 모두 나온다', () => {
  const html = site.page('/news/');
  const text = textOf(html);
  assert.equal([...html.matchAll(/<div class="news-title"[ >]/g)].length, feed.length);
  for (const n of feed) assert.ok(text.includes(squash(n.title)), `뉴스 제목이 없습니다: ${n.title}`);
  const links = tags(html, 'a').map((a) => a.href);
  for (const n of news) {
    assert.ok(text.includes(CATEGORY_LABEL[n.category]), `분류 이름이 없습니다: ${n.category}`);
    if (n.link) assert.ok(links.includes(n.link), `관련 링크가 없습니다: ${n.link}`);
  }
});

test('뉴스: 날짜가 최신순이고 연도별 제목이 있다', () => {
  const html = site.page('/news/');
  const dates = [...html.matchAll(/<time datetime="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(dates, [...dates].sort().reverse());
  const years = [...new Set(feed.map((n) => n.date.slice(0, 4)))];
  assert.deepEqual([...html.matchAll(/<h2>(\d{4})<\/h2>/g)].map((m) => m[1]), years);
});

test('구성원: 모든 구성원이 자기 구분 아래에 직책 순, 같은 직책은 구성원 순서 목록 순으로 나온다', () => {
  const html = site.page('/team/');
  const sections = Object.fromEntries([...html.matchAll(/<h2 id="(\w+)"[^>]*>([^<]*)<\/h2>([\s\S]*?)<\/section>/g)].map((m) => [m[1], { label: m[2], html: m[3] }]));
  const used = MEMBER_GROUPS.filter((g) => members.some((m) => m.group === g.key));
  assert.deepEqual(Object.keys(sections), used.map((g) => g.key), '구분의 순서나 종류가 다릅니다');
  for (const g of used) {
    assert.equal(sections[g.key].label, g.label);
    const names = [...sections[g.key].html.matchAll(/<div class="name"[^>]*>([^<]*)<\/div>/g)].map((m) => textOf(m[1]));
    const expected = sortMembers(members.filter((m) => m.group === g.key), teamOrder).map((m) => squash(m.name));
    assert.deepEqual(names, expected, `${g.label} 목록`);
  }
});

test('구성원: 직책과 이메일이 나오고, 사진이 있는 사람은 작게 만든 사진이 나온다', () => {
  const html = site.page('/team/');
  const text = textOf(html);
  const imgs = tags(html, 'img');
  const links = tags(html, 'a').map((a) => a.href);
  for (const m of members) {
    for (const line of m.role.split('/')) assert.ok(text.includes(squash(line)), `직책이 없습니다: ${m.name} ${line}`);
    if (m.email) assert.ok(links.includes(`mailto:${m.email}`), `이메일이 없습니다: ${m.name}`);
    if (!m.photo) continue;
    const img = imgs.find((i) => i.alt === m.name);
    assert.ok(img, `사진이 없습니다: ${m.name}`);
    assert.equal(img.loading, 'lazy');
    if (optimizable(m.photo)) assert.ok(img.srcset && img.width && img.height, `${m.name} 사진에 크기별 파일이나 width·height가 없습니다`);
  }
});

test('연구: 연구 이미지가 모두 연구 이미지 순서 목록 순으로 나오고, 설명이 대체 글자로 들어간다', () => {
  const html = site.page('/research/');
  const alts = tags(html.slice(html.indexOf('class="research-grid"'), html.indexOf('</main>')), 'img').map((i) => i.alt);
  assert.deepEqual(alts, sortResearch(research, researchOrder).map((r) => r.title));
});

test('연구: 글자가 읽히도록 큰 파일(1200px 이상, 원본이 작으면 원본 크기)을 함께 내보낸다', async () => {
  const html = site.page('/research/');
  const imgs = tags(html.slice(html.indexOf('class="research-grid"'), html.indexOf('</main>')), 'img');
  let checked = 0;
  for (const r of research.filter((x) => optimizable(x.image))) {
    // 만들어진 파일 이름은 "원본이름.해시.webp" 모양입니다.
    const name = decodeURI(path.parse(r.image).name);
    const img = imgs.find((i) => decodeURI(path.basename(i.src)).startsWith(`${name}.`));
    if (!img) continue;
    const { width } = await sharp(path.join(ROOT, imageFile(r.image))).metadata();
    const widest = Math.max(...srcsetWidths(img));
    assert.ok(widest >= Math.min(1200, width), `${r.image}: 가장 큰 파일이 ${widest}px 입니다 (원본 ${width}px)`);
    assert.ok(img.width && img.height, `${r.image}: width·height가 없습니다`);
    checked++;
  }
  if (research.some((x) => optimizable(x.image))) assert.ok(checked > 0, '연구 이미지와 만들어진 파일을 짝짓지 못했습니다');
});

test('모집: 맨 위 안내 글, 문의 이메일, 공개한 공고가 모두 나오고 게시 시작 전(예약) 공고는 없다', () => {
  const html = site.page('/vacancies/');
  const text = textOf(html);
  if (settings.site.vacancies) assert.ok(text.includes(plain(settings.site.vacancies)), 'Join us 맨 위 안내 글이 없습니다');
  if (settings.site.email) assert.ok(tags(html, 'a').some((a) => a.href === `mailto:${settings.site.email}`));
  const dir = path.join(ROOT, 'src/content/openings');
  const openings = fs.existsSync(dir) ? readContent('openings').map((e) => schemas.openings.parse(e.data)) : [];
  // 사이트는 빌드한 순간 기준이므로, 그 뒤에 시작일이 된 공고는 셀 수 없어 시험 시각과 빌드 시각이 거의 같다고 봅니다.
  const scheduled = (o) => isScheduled(parsePublishAt(o.publish_at), new Date());
  const shown = openings.filter((o) => o.published && !scheduled(o));
  assert.equal([...html.matchAll(/<li class="opening"/g)].length, shown.length);
  for (const o of shown) assert.ok(text.includes(squash(o.title)), `공고가 없습니다: ${o.title}`);
  for (const o of openings.filter((x) => (!x.published || scheduled(x)) && !shown.some((s) => squash(s.title) === squash(x.title)))) assert.ok(!text.includes(squash(o.title)), `숨긴 공고가 보입니다: ${o.title}`);
});

test('링크: 사이트 안으로 가는 링크가 모두 실제 페이지로 이어진다', () => {
  for (const url of [...PAGES, '/404.html']) {
    const html = site.page(url);
    for (const a of tags(html, 'a')) {
      const href = a.href ?? '';
      if (fromContent(href)) continue;
      if (href.startsWith('#')) assert.ok(html.includes(`id="${href.slice(1)}"`), `${url}: ${href} 로 갈 곳이 없습니다`);
      else if (href.startsWith('/')) assert.ok(pageFile(site.dist, href), `${url}: 깨진 링크 ${href}`);
    }
  }
});

test('링크: 새 창으로 여는 링크에는 rel="noopener"가 붙어 있다', () => {
  for (const url of PAGES) {
    for (const a of tags(site.page(url), 'a')) {
      if (a.target === '_blank') assert.match(a.rel ?? '', /noopener/, `${url}: ${a.href}`);
    }
  }
});

test('이미지: 모든 이미지 파일이 실제로 있고 대체 글자가 있다', () => {
  for (const url of [...PAGES, '/404.html']) {
    for (const img of tags(site.page(url), 'img')) {
      assert.ok('alt' in img, `${url}: alt가 없는 이미지 ${img.src}`);
      const files = [img.src, ...(img.srcset ?? '').split(',').map((s) => s.trim().split(' ')[0])].filter(Boolean);
      for (const f of files) if (f.startsWith('/') && !fromContent(f)) assert.ok(pageFile(site.dist, f), `${url}: 깨진 이미지 ${f}`);
    }
  }
});

test('이미지: 크기별로 만든 파일은 모두 WebP이고, 원본보다 크게 늘리지 않는다', () => {
  for (const url of PAGES) {
    for (const img of tags(site.page(url), 'img').filter((i) => i.srcset)) {
      for (const part of img.srcset.split(',')) assert.match(part.trim().split(' ')[0], /\.webp$/, `${url}: ${part}`);
      assert.equal(Math.max(...srcsetWidths(img)), Number(img.width), `${url}: ${img.src} 의 width가 가장 큰 파일과 다릅니다`);
    }
  }
});

test('스타일과 아이콘: 페이지가 쓰는 CSS 파일과 아이콘이 실제로 있다', () => {
  for (const url of PAGES) {
    for (const link of tags(site.page(url), 'link')) {
      if ((link.href ?? '').startsWith('/') && link.rel !== 'canonical') assert.ok(pageFile(site.dist, link.href), `${url}: ${link.href} 파일이 없습니다`);
    }
  }
});

test('관리 화면: /admin 과 설정 파일이 사이트에 함께 실린다', () => {
  assert.ok(fs.existsSync(path.join(site.dist, 'admin/index.html')));
  assert.ok(fs.existsSync(path.join(site.dist, 'admin/config.yml')));
});

test('예전 주소: /allnews.html 은 News 페이지로 넘어간다', () => {
  assert.match(site.page('/allnews.html'), /url=\/news\//);
});

// ───────── 검색·공유 정보 (자세한 검사는 tests/seo.test.mjs) ─────────

const meta = (html, key) => tags(html, 'meta').find((m) => m.name === key || m.property === key)?.content;

test('검색·공유: sitemap에 메뉴의 모든 페이지가 있고, 페이지마다 다른 설명과 미리보기 정보가 있다', () => {
  const xml = fs.readFileSync(path.join(site.dist, 'sitemap.xml'), 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  // 메뉴 페이지 + 공개한 공고마다 하나씩 있는 공고 상세 페이지(/vacancies/<id>/)
  const isOpening = (/** @type {string} */ p) => /^\/vacancies\/[^/]+\/$/.test(p);
  assert.deepEqual(locs.filter((p) => !isOpening(p)).sort(), [...PAGES].sort());
  for (const p of locs.filter(isOpening)) {
    assert.ok(pageFile(site.dist, p), `${p}: 공고 상세 페이지 파일이 없습니다`);
    assert.ok(meta(site.page(p), 'description'), `${p}: 설명이 없습니다`);
  }
  assert.match(fs.readFileSync(path.join(site.dist, 'robots.txt'), 'utf8'), /^Sitemap: https:\/\/\S+\/sitemap\.xml$/m);
  const descriptions = PAGES.map((url) => meta(site.page(url), 'description'));
  assert.equal(new Set(descriptions).size, PAGES.length, '페이지마다 설명이 달라야 합니다');
  for (const url of PAGES) {
    const html = site.page(url);
    for (const key of ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card']) assert.ok(meta(html, key), `${url}: ${key} 가 없습니다`);
    assert.ok(pageFile(site.dist, new URL(meta(html, 'og:image')).pathname), `${url}: 미리보기 그림 파일이 없습니다`);
  }
});

test('검색·공유: 구조화 데이터의 문법이 맞고, 논문 수가 화면에 보이는 논문 수와 같다', () => {
  const read = (url) => [...site.page(url).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.ok(read('/').some((d) => d['@type'] === 'ResearchOrganization'));
  const list = read('/publications/')[0].mainEntity;
  const shown = publications.filter((p) => p.title);
  assert.equal(list.numberOfItems, shown.length);
  assert.equal(list.itemListElement?.length ?? 0, shown.length);
  const names = new Set((list.itemListElement ?? []).map((e) => squash(e.item.name)));
  for (const p of shown) assert.ok(names.has(squash(p.title)), `구조화 데이터에 없는 논문: ${p.title}`);
});
