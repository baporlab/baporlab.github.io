// 기능: 검색·공유 정보 — sitemap, robots.txt, 페이지별 제목·설명, 대표 주소, 공유 미리보기, 구조화 데이터, 언어 표시
// 화면에는 보이지 않는 부분이라, 빌드 결과(HTML)를 읽어 확인합니다. 시험용 내용을 넣은 임시 복사본을 씁니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import sharp from 'sharp';
import {
  DEFAULT_DESCRIPTION,
  DESCRIPTION_MAX,
  GROUP_KO,
  NOINDEX_PAGES,
  describe,
  langOf,
  ldJson,
  organizationLd,
  pagePaths,
  plainText,
  prune,
  publicationsLd,
  robotsTxt,
  sitemapXml,
  summarize,
} from '../src/lib/seo.mjs';
import { MEMBER_GROUPS } from '../src/lib/rules.mjs';
import { buildSite, pageFile, removeSite, tags, textOf } from './helpers.mjs';

const SITE = 'https://baporlab.github.io';
const PAGES = ['/', '/news/', '/publications/', '/research/', '/team/', '/vacancies/'];

// ───────── 글자 다루기 (빌드 없이) ─────────

test('언어 표시: 영어로만 된 글은 en, 한글이 섞였거나 글자가 없으면 표시하지 않는다(페이지 기본 언어 한국어)', () => {
  assert.equal(langOf('Hypotension prediction'), 'en');
  assert.equal(langOf('Journal of Clinical Medicine', 'A < B'), 'en');
  assert.equal(langOf('<p>We are <strong>hiring</strong>!</p>'), 'en');
  assert.equal(langOf('김동규 박사과정, Korea Clinical Datathon 2024 최우수상'), undefined);
  assert.equal(langOf('2026'), undefined);
  assert.equal(langOf(''), undefined);
  assert.equal(langOf(undefined, null), undefined);
});

test('설명: 꾸밈 기호를 걷어 내고, 길면 문장 단위로 줄인다', () => {
  assert.equal(plainText('## 제목\n\n**굵게** [링크](https://example.com) <b>태그</b>\n- 항목'), '제목 굵게 링크 태그 항목');
  assert.equal(summarize('짧은 글입니다.'), '짧은 글입니다.');
  const long = `첫 문장입니다. ${'둘째 문장은 아주 깁니다 '.repeat(20)}.`;
  assert.equal(summarize(long), '첫 문장입니다.');
  // 숫자 속의 점이나 줄임말이 있어도 앞부분을 잃지 않습니다.
  assert.equal(summarize(`Version 1.5 is out! See example.com for details. ${'x'.repeat(200)}`), 'Version 1.5 is out! See example.com for details.');
  const oneLong = '낱말 '.repeat(100).trim();
  const cut = summarize(oneLong);
  assert.ok(cut.length <= DESCRIPTION_MAX && cut.endsWith('…'), cut);
  assert.equal(summarize(undefined), '');
});

test('설명: 페이지별 문구는 사이트 내용에서 만들고, 내용이 비어도 문장이 된다', () => {
  assert.equal(describe.home({ intro: '소개 **글**입니다.', headline: 'Headline' }), '소개 글입니다.');
  assert.equal(describe.home({ headline: 'Headline' }), 'Headline');
  assert.equal(describe.home({}), DEFAULT_DESCRIPTION);
  assert.equal(describe.home(), DEFAULT_DESCRIPTION);

  assert.equal(describe.publications('Lab', [2024, 2020, 0]), 'Lab에서 발표한 논문 3편(2020–2024년)의 제목, 저자, 학술지, DOI를 연도별로 볼 수 있습니다.');
  assert.equal(describe.publications('Lab', [2024, 2024]), 'Lab에서 발표한 논문 2편(2024년)의 제목, 저자, 학술지, DOI를 연도별로 볼 수 있습니다.');
  assert.equal(describe.publications('Lab', [0]), 'Lab에서 발표한 논문 1편의 제목, 저자, 학술지, DOI를 연도별로 볼 수 있습니다.');
  assert.equal(describe.publications('Lab', []), 'Lab에서 발표한 논문 목록입니다.');

  assert.equal(describe.research('Lab', ['A', 'B']), 'Lab의 연구 주제를 그림으로 소개합니다. A, B');
  assert.equal(describe.research('Lab', []), 'Lab의 연구 주제를 그림으로 소개합니다.');
  const many = describe.research('Lab', Array.from({ length: 40 }, (_, i) => `Research topic number ${i}`));
  assert.ok(many.length <= DESCRIPTION_MAX && many.endsWith(' 등'), many);

  // 구성원이 있는 구분만, Team 페이지에 나오는 순서로 적습니다.
  assert.equal(describe.team('Lab', ['staff', 'professor', 'professor']), 'Lab에서 함께 연구하는 구성원(교수, 스태프)을 소개합니다.');
  assert.equal(describe.team('Lab', ['alumni']), 'Lab에서 함께 연구하는 구성원(졸업생)을 소개합니다.');
  assert.equal(describe.team('Lab', []), 'Lab의 구성원을 소개합니다.');
  for (const g of MEMBER_GROUPS) assert.ok(GROUP_KO[g.key], `구성원 구분 ${g.key}의 한국어 이름이 src/lib/seo.mjs의 GROUP_KO에 없습니다`);

  for (const text of [describe.team('Lab'), describe.news('Lab'), describe.vacancies('Lab')]) {
    assert.ok(text.startsWith('Lab') && text.length <= DESCRIPTION_MAX, text);
  }
  assert.match(describe.news('Lab'), /논문, 과제, 수상, 구성원, 발표 소식/);
});

test('sitemap: 페이지 파일 목록에서 주소를 만들고 오류 페이지·부분 파일·내용에 따라 정해지는 주소는 뺀다', () => {
  const files = ['./index.astro', './team.astro', './404.astro', './500.astro', './_draft.astro', './news/index.astro', './news/[id].astro', './a/b.astro'];
  assert.deepEqual(pagePaths(files), ['/', '/a/b/', '/news/', '/team/']);
  const xml = sitemapXml(['/', '/a&b/'], SITE);
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  assert.ok(xml.includes(`<loc>${SITE}/</loc>`));
  assert.ok(xml.includes(`<loc>${SITE}/a&amp;b/</loc>`), '주소의 & 는 바꿔 적어야 XML이 깨지지 않습니다');
});

test('robots.txt: 사이트 전체를 열어 두고 sitemap 주소를 알린다', () => {
  const lines = robotsTxt(SITE).trim().split('\n');
  assert.deepEqual(lines, ['User-agent: *', 'Allow: /', '', `Sitemap: ${SITE}/sitemap.xml`]);
});

test('구조화 데이터: 빈 값은 모두 빠지고, 내용에 </script>가 있어도 태그가 끊기지 않는다', () => {
  assert.deepEqual(prune({ a: '', b: [], c: { '@type': 'X', name: ' ' }, d: null, e: undefined, f: [{ '@type': 'Y', name: '' }], g: 0, h: ' 값 ' }), { g: 0, h: '값' });
  assert.equal(prune({ '@type': 'Person', name: '' }), undefined, '종류만 남은 묶음은 넣지 않습니다');
  const json = ldJson({ '@type': 'Thing', name: 'A </script><script>alert(1)</script> B' });
  assert.ok(!json.includes('<'), json);
  assert.equal(JSON.parse(json).name, 'A </script><script>alert(1)</script> B');
  assert.equal(JSON.parse(json)['@context'], 'https://schema.org');
  assert.equal(ldJson({ '@type': 'Thing', name: '' }), '');
});

test('구조화 데이터: 논문은 있는 값만 싣는다 (제목만 있는 논문에는 저자·학술지·연도가 없음)', () => {
  const ld = prune(
    publicationsLd({
      url: `${SITE}/publications/`,
      name: 'Publications',
      pubs: [
        { doi: '10.1/full', title: 'Full', authors: ['A B', ''], journal: 'J', date: new Date('2024-05-06') },
        { doi: '10.1/bare', title: 'Bare', authors: [], journal: '', date: undefined },
      ],
    }),
  );
  const [full, bare] = ld.mainEntity.itemListElement.map((e) => e.item);
  assert.deepEqual(full, {
    '@type': 'ScholarlyArticle',
    name: 'Full',
    author: [{ '@type': 'Person', name: 'A B' }],
    isPartOf: { '@type': 'Periodical', name: 'J' },
    datePublished: '2024',
    identifier: { '@type': 'PropertyValue', propertyID: 'DOI', value: '10.1/full' },
    sameAs: 'https://doi.org/10.1/full',
  });
  assert.deepEqual(Object.keys(bare), ['@type', 'name', 'identifier', 'sameAs']);
  assert.equal(ld.mainEntity.numberOfItems, 2);
});

test('구조화 데이터: 연구실 정보는 비운 칸(이메일·주소 등)을 빼고 싣는다', () => {
  const ld = prune(organizationLd({ site: SITE, name: 'Lab', description: '', email: undefined, address: '' }));
  assert.deepEqual(ld, { '@type': 'ResearchOrganization', '@id': `${SITE}/#organization`, name: 'Lab', url: `${SITE}/` });
});

// ───────── 빌드 결과 ─────────

const P = 'src/content/publications';
const SETTINGS = 'src/content/settings';
const INTRO = 'ZZ 연구실은 시험용 소개 글을 **첫 문장**으로 씁니다. 둘째 문장입니다.';
let site;
let bare;
before(() => {
  site = buildSite({
    [`${SETTINGS}/site.yml`]: 'name: ZZ Lab\naddress: ZZ Building, Seoul\nemail: zz-lab@example.com\nvacancies: We are hiring!\n',
    [`${SETTINGS}/home.yml`]: `headline: ZZ Headline & More\nsubheadline: 한글 부제\nintro: ${INTRO}\n`,
    // 관리 화면에서 새로 올린 논문들
    [`${P}/zz-seo-full.yml`]: 'doi: 10.9999/zz-seo-full\ntitle: ZZ SEO Full Paper\nauthors:\n  - Gil-Dong Hong\n  - Jane Doe\njournal: ZZ Journal of Tests\ndate: 2098-03-04\nnews: false\n',
    // 제목만 있는 논문 (저자·학술지·날짜를 비운 채 저장)
    [`${P}/zz-seo-bare.yml`]: "doi: 10.9999/zz-seo-bare\ntitle: ZZ 한글 제목 논문\nauthors: []\njournal: ''\ndate: ''\nnews: false\n",
    // 제목에 태그 모양 글자가 있는 논문
    [`${P}/zz-seo-tag.yml`]: 'doi: 10.9999/zz-seo-tag\ntitle: "ZZ Paper </script><b>bold</b> & more"\ndate: 2097-01-01\nnews: false\n',
    // 제목이 아직 없는 논문 (화면에 나오지 않음)
    [`${P}/zz-seo-untitled.yml`]: "doi: 10.9999/zz-seo-untitled\ntitle: ''\nauthors:\n  - Nobody\njournal: Hidden Journal\ndate: 2096-01-01\nnews: false\n",
  });
  // 사이트 설정을 모두 비운 경우
  bare = buildSite({
    [`${SETTINGS}/site.yml`]: "name: ''\naddress: ''\nemail: ''\nvacancies: ''\n",
    [`${SETTINGS}/home.yml`]: "headline: ''\nsubheadline: ''\nintro: ''\n",
  });
});
after(() => {
  if (site) removeSite(site.root);
  if (bare) removeSite(bare.root);
});

const meta = (html, key) => tags(html, 'meta').find((m) => m.name === key || m.property === key)?.content;
const link = (html, rel) => tags(html, 'link').find((l) => l.rel === rel)?.href;
const title = (html) => textOf(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
/** 페이지에 실린 구조화 데이터 묶음들. JSON 문법이 틀리면 여기서 실패합니다. */
const structured = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
/** dist 안의 모든 HTML 페이지 주소 */
function htmlPages(dist, dir = '') {
  return fs.readdirSync(path.join(dist, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) return htmlPages(dist, rel);
    return e.name.endsWith('.html') ? [rel.replace(/\/index\.html$/, '/')] : [];
  });
}

test('sitemap: 검색에 나와야 하는 페이지가 모두 들어 있고, 관리 화면과 404는 없다', () => {
  const xml = fs.readFileSync(path.join(site.dist, 'sitemap.xml'), 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  // 공고 상세 페이지(/vacancies/<id>/)는 공개한 공고 수만큼 더 들어갑니다.
  const openingPages = fs.existsSync(path.join(site.dist, 'vacancies'))
    ? fs.readdirSync(path.join(site.dist, 'vacancies'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `${SITE}/vacancies/${e.name}/`)
    : [];
  assert.deepEqual(locs.filter((l) => !openingPages.includes(l)), PAGES.map((p) => SITE + p));
  assert.deepEqual(locs.filter((l) => openingPages.includes(l)).sort(), openingPages.sort());
  assert.ok(!xml.includes('admin') && !xml.includes('404'));
  // 빌드된 HTML 가운데 noindex가 아닌 Astro 페이지 = sitemap. 페이지를 더하거나 빼면 sitemap도 함께 바뀌어야 합니다.
  const indexable = htmlPages(site.dist)
    .filter((url) => !meta(site.page(url), 'robots')?.includes('noindex'))
    .filter((url) => link(site.page(url), 'canonical')?.startsWith(SITE))
    .map((url) => SITE + url);
  assert.deepEqual(indexable.sort(), [...locs].sort());
});

test('sitemap: 적힌 주소는 그 페이지의 대표 주소(canonical)와 같고, 실제 파일이 있다', () => {
  for (const url of PAGES) {
    assert.ok(pageFile(site.dist, url), url);
    assert.equal(link(site.page(url), 'canonical'), SITE + url);
    assert.equal(meta(site.page(url), 'og:url'), SITE + url);
  }
});

test('robots.txt: 사이트에 실리고, 적힌 sitemap 파일이 실제로 있다', () => {
  const txt = fs.readFileSync(path.join(site.dist, 'robots.txt'), 'utf8');
  const sitemap = txt.match(/^Sitemap: (\S+)$/m)?.[1];
  assert.equal(sitemap, `${SITE}/sitemap.xml`);
  assert.ok(fs.existsSync(path.join(site.dist, new URL(sitemap).pathname)));
  assert.doesNotMatch(txt, /^Disallow: \/\s*$/m, '사이트 전체를 막으면 안 됩니다');
  for (const url of PAGES) assert.equal(link(site.page(url), 'sitemap'), '/sitemap.xml');
});

test('제목과 설명: 페이지마다 다르고, 설명은 비어 있지 않으며 너무 길지 않다', () => {
  const titles = PAGES.map((url) => title(site.page(url)));
  const descriptions = PAGES.map((url) => meta(site.page(url), 'description'));
  assert.equal(new Set(titles).size, PAGES.length, `제목이 겹칩니다: ${titles.join(' | ')}`);
  assert.equal(new Set(descriptions).size, PAGES.length, `설명이 겹칩니다: ${descriptions.join(' | ')}`);
  for (const d of descriptions) assert.ok(d && d.length >= 20 && d.length <= DESCRIPTION_MAX, d);
  // 설명을 빼먹은 페이지는 기본 문구로 채워지므로, 기본 문구가 보이면 빼먹은 것입니다.
  for (const [i, d] of descriptions.entries()) assert.notEqual(d, DEFAULT_DESCRIPTION, `${PAGES[i]}: 페이지 설명이 없어 기본 문구가 나왔습니다`);
  for (const t of titles) assert.ok(t.includes('ZZ Lab'), `제목에 사이트 이름이 없습니다: ${t}`);
});

test('제목과 설명: 홈은 사이트 이름과 큰 제목, 소개 글의 첫 문장을 쓴다 (관리 화면에서 바꾸면 함께 바뀜)', () => {
  const html = site.page('/');
  assert.equal(title(html), 'ZZ Lab · ZZ Headline & More');
  assert.equal(meta(html, 'description'), 'ZZ 연구실은 시험용 소개 글을 첫 문장으로 씁니다. 둘째 문장입니다.');
});

test('제목과 설명: 논문 설명의 편수와 연도는 화면에 보이는 논문과 같다', () => {
  const html = site.page('/publications/');
  const shown = [...html.matchAll(/<li class="pub"[ >]/g)].length;
  const d = meta(html, 'description');
  assert.match(d, new RegExp(`^ZZ Lab에서 발표한 논문 ${shown}편\\(\\d{4}–2098년\\)`), d);
  assert.equal(title(html), 'Publications · ZZ Lab');
});

test('공유 미리보기: 모든 페이지에 제목·설명·그림 정보가 있고 본문 정보와 같다', () => {
  for (const url of [...PAGES, '/404.html']) {
    const html = site.page(url);
    assert.equal(meta(html, 'og:title'), title(html), url);
    assert.equal(meta(html, 'og:description'), meta(html, 'description'), url);
    assert.equal(meta(html, 'twitter:title'), title(html), url);
    assert.equal(meta(html, 'twitter:description'), meta(html, 'description'), url);
    assert.equal(meta(html, 'og:type'), 'website', url);
    assert.equal(meta(html, 'og:site_name'), 'ZZ Lab', url);
    assert.equal(meta(html, 'og:locale'), 'ko_KR', url);
    assert.equal(meta(html, 'twitter:card'), 'summary_large_image', url);
    assert.equal(meta(html, 'twitter:image'), meta(html, 'og:image'), url);
    assert.ok(meta(html, 'og:image:alt'), url);
  }
});

test('공유 미리보기: 그림은 전체 주소로 적히고, 실제 파일이 있으며, 적힌 형식·크기와 같고 미리보기에 쓸 만큼 크다', async () => {
  const html = site.page('/');
  const image = meta(html, 'og:image');
  assert.ok(image.startsWith(`${SITE}/`), image);
  const file = pageFile(site.dist, new URL(image).pathname);
  assert.ok(file, `${image} 파일이 빌드 결과에 없습니다`);
  const info = await sharp(file).metadata();
  assert.ok(['jpeg', 'png'].includes(info.format), `메신저·SNS가 읽을 수 있는 형식(JPEG·PNG)이어야 합니다: ${info.format}`);
  assert.equal(meta(html, 'og:image:type'), `image/${info.format}`);
  assert.equal(Number(meta(html, 'og:image:width')), info.width);
  assert.equal(Number(meta(html, 'og:image:height')), info.height);
  assert.ok(info.width >= 600 && info.height >= 315, `큰 미리보기로 나오려면 600x315 이상이어야 합니다 (${info.width}x${info.height})`);
  assert.ok(fs.statSync(file).size < 1024 * 1024, '미리보기 그림이 너무 큽니다');
});

test('검색 제외: 404에는 noindex가 붙고 대표 주소를 적지 않는다. 다른 페이지에는 noindex가 없다', () => {
  const notFound = site.page('/404.html');
  assert.equal(meta(notFound, 'robots'), 'noindex');
  assert.equal(link(notFound, 'canonical'), undefined);
  assert.equal(meta(notFound, 'og:url'), undefined);
  assert.ok(NOINDEX_PAGES.includes('/404/'));
  for (const url of PAGES) assert.equal(meta(site.page(url), 'robots'), undefined, url);
  assert.equal(meta(site.page('/admin/'), 'robots'), 'noindex', '관리 화면은 검색에 나오지 않아야 합니다');
});

test('구조화 데이터: 홈에 연구실 정보와 사이트 이름이 사이트 설정 값 그대로 실린다', () => {
  const data = structured(site.page('/'));
  const org = data.find((d) => d['@type'] === 'ResearchOrganization');
  const web = data.find((d) => d['@type'] === 'WebSite');
  assert.equal(data.length, 2);
  assert.equal(org['@context'], 'https://schema.org');
  assert.equal(org.name, 'ZZ Lab');
  assert.equal(org.url, `${SITE}/`);
  assert.equal(org.email, 'zz-lab@example.com');
  assert.equal(org.address, 'ZZ Building, Seoul');
  assert.equal(org.description, meta(site.page('/'), 'description'));
  assert.equal(org.logo, meta(site.page('/'), 'og:image'));
  assert.deepEqual(web, { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'ZZ Lab', url: `${SITE}/`, inLanguage: 'ko' });
  for (const url of PAGES.filter((p) => !['/', '/publications/'].includes(p))) assert.equal(structured(site.page(url)).length, 0, url);
});

test('구조화 데이터: 논문 목록은 화면에 보이는 논문과 같고, 새로 올린 논문이 저절로 들어간다', () => {
  const html = site.page('/publications/');
  const [page, ...rest] = structured(html);
  assert.equal(rest.length, 0);
  assert.equal(page['@type'], 'CollectionPage');
  assert.equal(page.url, `${SITE}/publications/`);
  const items = page.mainEntity.itemListElement;
  const shown = [...html.matchAll(/<li class="pub"[ >]/g)].length;
  assert.equal(items.length, shown);
  assert.equal(page.mainEntity.numberOfItems, shown);
  assert.deepEqual(items.map((e) => e.position), items.map((_, i) => i + 1));
  // 화면과 같은 순서(최신순): 시험 논문 2098 → 2097 이 맨 앞
  assert.deepEqual(items.slice(0, 2).map((e) => e.item.name), ['ZZ SEO Full Paper', 'ZZ Paper </script><b>bold</b> & more']);

  const full = items[0].item;
  assert.deepEqual(full, {
    '@type': 'ScholarlyArticle',
    name: 'ZZ SEO Full Paper',
    author: [{ '@type': 'Person', name: 'Gil-Dong Hong' }, { '@type': 'Person', name: 'Jane Doe' }],
    isPartOf: { '@type': 'Periodical', name: 'ZZ Journal of Tests' },
    datePublished: '2098',
    identifier: { '@type': 'PropertyValue', propertyID: 'DOI', value: '10.9999/zz-seo-full' },
    sameAs: 'https://doi.org/10.9999/zz-seo-full',
  });
  const bareItem = items.find((e) => e.item.name === 'ZZ 한글 제목 논문').item;
  assert.deepEqual(Object.keys(bareItem), ['@type', 'name', 'identifier', 'sameAs'], '비운 칸은 싣지 않습니다');
  assert.ok(!JSON.stringify(page).includes('zz-seo-untitled'), '제목이 없어 화면에 안 나오는 논문은 싣지 않습니다');
});

test('구조화 데이터: 빈 값이 하나도 없고, schema.org에 있는 종류와 항목 이름만 쓴다', () => {
  // 종류별로 쓸 수 있는 항목 (https://schema.org 의 해당 종류 문서 기준)
  const allowed = {
    ResearchOrganization: ['name', 'url', 'description', 'logo', 'email', 'address'],
    WebSite: ['name', 'url', 'inLanguage'],
    CollectionPage: ['name', 'url', 'mainEntity'],
    ItemList: ['numberOfItems', 'itemListElement'],
    ListItem: ['position', 'item'],
    ScholarlyArticle: ['name', 'author', 'isPartOf', 'datePublished', 'identifier', 'sameAs'],
    Person: ['name'],
    Periodical: ['name'],
    PropertyValue: ['propertyID', 'value'],
  };
  const walk = (node, where) => {
    if (Array.isArray(node)) {
      assert.ok(node.length > 0, `${where}: 빈 목록`);
      node.forEach((n, i) => walk(n, `${where}[${i}]`));
    } else if (node && typeof node === 'object') {
      assert.ok(allowed[node['@type']], `${where}: 모르는 종류 ${node['@type']}`);
      for (const [key, value] of Object.entries(node)) {
        if (!key.startsWith('@')) assert.ok(allowed[node['@type']].includes(key), `${where}: ${node['@type']}에 없는 항목 ${key}`);
        walk(value, `${where}.${key}`);
      }
    } else {
      assert.ok(node !== null && node !== undefined && node !== '', `${where}: 빈 값`);
    }
  };
  for (const url of ['/', '/publications/']) structured(site.page(url)).forEach((d, i) => walk(d, `${url}#${i}`));
  for (const s of structured(site.page('/publications/'))[0].mainEntity.itemListElement) {
    assert.match(s.item.sameAs, /^https:\/\/doi\.org\/10\.\d{4,9}\/\S+$/);
    if (s.item.datePublished) assert.match(s.item.datePublished, /^\d{4}$/);
  }
});

test('구조화 데이터: 제목에 태그 모양 글자가 있어도 페이지가 깨지지 않는다', () => {
  const html = site.page('/publications/');
  assert.equal([...html.matchAll(/<script type="application\/ld\+json">/g)].length, 1);
  assert.ok(!html.includes('</script><b>bold</b>'), '제목의 </script>가 그대로 실리면 안 됩니다');
  assert.ok(textOf(html).includes('ZZ Paper </script><b>bold</b> & more'), '화면에는 글자 그대로 보입니다');
});

test('언어 표시: 페이지는 한국어(ko)이고, 영어로만 된 부분에만 en이 붙는다', () => {
  for (const url of [...PAGES, '/404.html']) assert.match(site.page(url), /<html lang="ko">/, url);
  const pubs = site.page('/publications/');
  const body = pubs.slice(pubs.indexOf('<body'));
  const li = (name) => body.slice(body.lastIndexOf('<li class="pub"', body.indexOf(name)), body.indexOf(name));
  assert.match(li('ZZ SEO Full Paper'), /^<li class="pub" lang="en">/);
  assert.match(li('ZZ 한글 제목 논문'), /^<li class="pub">/);
  const home = site.page('/');
  assert.match(home, /<nav class="site-nav" lang="en">/);
  assert.match(home, /<p class="headline" lang="en">/);
  assert.match(home, /<p class="subheadline">한글 부제<\/p>/);
  assert.match(home, /<div class="intro">/);
  assert.match(site.page('/vacancies/'), /<div class="prose" lang="en">/);
});

test('빈 설정: 사이트 이름·주소·이메일·소개 글을 모두 비워도 빌드되고, 기본 문구를 쓰며 빈 값을 싣지 않는다', () => {
  const html = bare.page('/');
  assert.equal(title(html), 'BAPOR Lab');
  assert.equal(meta(html, 'description'), DEFAULT_DESCRIPTION);
  const org = structured(html).find((d) => d['@type'] === 'ResearchOrganization');
  assert.deepEqual(Object.keys(org).sort(), ['@context', '@id', '@type', 'description', 'logo', 'name', 'url'], '이메일·주소처럼 비운 칸은 싣지 않습니다');
  assert.equal(org.name, 'BAPOR Lab');
  for (const url of PAGES) {
    const d = meta(bare.page(url), 'description');
    assert.ok(d && !d.includes('undefined'), `${url}: ${d}`);
    assert.ok(title(bare.page(url)).includes('BAPOR Lab'), url);
  }
  assert.doesNotMatch(bare.log, /\[WARN\]|\[ERROR\]/);
});
