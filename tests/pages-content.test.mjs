// 기능: 내용에 따라 페이지가 달라지는 부분 — 시험용 내용을 넣은 임시 복사본을 빌드해 확인합니다(실제 내용은 건드리지 않음)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT, buildSite, removeSite, tags, textOf } from './helpers.mjs';

const P = 'src/content/publications';
// 시험용 구성원 사진: 연구실 로고 뒤에 이름을 덧붙여 씁니다(내용이 똑같으면 빌드가 한 파일로 합쳐 이름으로 찾을 수 없음).
const photo = (name) => Buffer.concat([fs.readFileSync(path.join(ROOT, 'src/assets/images/logo/lab-logo.jpg')), Buffer.from(name)]);
let site;
before(() => {
  site = buildSite({
    // 제목이 아직 없는 논문(DOI 자동 입력 전이거나 실패), 관리 화면처럼 빈 칸을 빈 글자로 저장
    [`${P}/zz-test-untitled.yml`]: "doi: 10.9999/zz-test-untitled\ntitle: ''\nauthors: []\njournal: ''\ndate: ''\nnews: true\n",
    // 제목은 있지만 날짜가 없는 논문
    [`${P}/zz-test-nodate.yml`]: 'doi: 10.9999/zz-test-nodate\ntitle: ZZ 날짜 없는 시험 논문\nnews: true\n',
    // 뉴스에 올리는 논문, 한글 뉴스 제목 있음
    [`${P}/zz-test-news.yml`]: 'doi: 10.9999/zz-test-news\ntitle: ZZ Test Paper <b>&</b> Title\njournal: ZZ Journal\ndate: 2099-01-02\nnews: true\nnews_title: ZZ 시험 논문 게재\n',
    // 같은 논문을 주소째·대문자로 한 번 더 저장한 파일 (사이트에는 하나만)
    [`${P}/zz-test-news-copy.yml`]: 'doi: https://doi.org/10.9999/ZZ-TEST-NEWS\ntitle: ZZ Test Paper <b>&</b> Title\njournal: ZZ Journal\ndate: 2099-01-02\nnews: true\nnews_title: ZZ 시험 논문 게재\n',
    // 뉴스에 올리지 않는 논문
    [`${P}/zz-test-quiet.yml`]: 'doi: 10.9999/zz-test-quiet\ntitle: ZZ 조용한 시험 논문\ndate: 2099-01-03\nnews: false\n',
    // 사진이 없는 구성원, 직책 두 줄
    'src/content/members/zz-test.yml': 'name: ZZ시험\ngroup: alumni\nrole: 첫째 줄 / 둘째 줄\norder: 1\n',
    // 퇴사로 표시한 구성원(순서 목록에도 남아 있음)과 표시를 끈 구성원
    'src/content/members/zz-left.yml': 'name: ZZ퇴사\ngroup: researcher\nrole: ZZ Left Role\nphoto: /images/team/zz-left-photo.jpg\nemail: zz-left@example.org\nleft: true\n',
    'src/content/members/zz-stay.yml': 'name: ZZ재직\ngroup: researcher\nrole: ZZ Stay Role\nphoto: /images/team/zz-stay-photo.jpg\nleft: false\n',
    'src/content/settings/team.yml': 'order:\n  - zz-left\n  - zz-stay\n',
    'src/assets/images/team/zz-left-photo.jpg': photo('zz-left'),
    'src/assets/images/team/zz-stay-photo.jpg': photo('zz-stay'),
    // 링크가 없는 뉴스, 본문에 굵은 글씨
    'src/content/news/2099-01-01-zz.md': '---\ntitle: ZZ 시험 소식\ndate: 2099-01-01\ncategory: award\n---\n\n본문의 **굵은 글씨**\n',
  });
});
after(() => site && removeSite(site.root));

test('논문: 제목이 아직 없는 논문은 Publications 페이지와 뉴스에 나오지 않는다 (빌드는 성공)', () => {
  assert.ok(!site.page('/publications/').includes('zz-test-untitled'));
  assert.ok(!site.page('/news/').includes('zz-test-untitled'));
});

test('논문: 날짜가 없는 논문은 "연도 미상"에 나오고 뉴스에는 올리지 않는다', () => {
  const html = site.page('/publications/');
  const section = html.slice(html.indexOf('id="y0"'));
  assert.match(html, /<h2 id="y0">연도 미상<\/h2>/);
  assert.ok(section.includes('ZZ 날짜 없는 시험 논문'));
  assert.ok(!site.page('/news/').includes('ZZ 날짜 없는 시험 논문'));
});

test('논문: 같은 DOI가 두 파일에 있어도 Publications와 뉴스에 한 번만 나온다', () => {
  const count = (html, s) => html.split(s).length - 1;
  assert.equal(count(site.page('/publications/'), 'ZZ Test Paper &lt;b&gt;'), 1);
  assert.equal(count(site.page('/news/'), 'ZZ 시험 논문 게재'), 1);
});

test('논문: 제목의 특수문자는 글자 그대로 보인다 (태그로 해석되지 않음)', () => {
  assert.ok(site.page('/publications/').includes('ZZ Test Paper &lt;b&gt;&amp;&lt;/b&gt; Title'));
});

test('뉴스: "홈 뉴스에 표시"를 켠 논문은 한글 뉴스 제목으로 올라가고 DOI로 연결된다', () => {
  const html = site.page('/news/');
  const link = tags(html, 'a').find((a) => a.href === 'https://doi.org/10.9999/zz-test-news');
  assert.ok(link, 'DOI 링크가 없습니다');
  const text = textOf(html);
  assert.ok(text.includes('ZZ 시험 논문 게재'));
  assert.ok(text.includes('“ZZ Test Paper <b>&</b> Title” — ZZ Journal 게재'), '원래 논문 제목과 저널이 함께 나와야 합니다');
});

test('뉴스: "홈 뉴스에 표시"를 끈 논문은 Publications에만 나오고 뉴스에는 나오지 않는다', () => {
  assert.ok(site.page('/publications/').includes('ZZ 조용한 시험 논문'));
  assert.ok(!site.page('/news/').includes('ZZ 조용한 시험 논문'));
  assert.ok(!site.page('/').includes('ZZ 조용한 시험 논문'));
});

test('뉴스: 새 소식이 홈 화면 맨 위에 올라온다', () => {
  const home = site.page('/');
  const box = home.slice(home.indexOf('class="news-box"'));
  const first = textOf(box.match(/<div class="news-title"[^>]*>([\s\S]*?)<\/div>/)[1]);
  assert.equal(first, 'ZZ 시험 논문 게재');
  assert.ok(textOf(box).includes('ZZ 시험 소식'));
});

test('뉴스: 링크가 없는 소식은 제목이 링크가 아니고, 본문 꾸밈이 적용된다', () => {
  const html = site.page('/news/');
  assert.match(html, /<div class="news-title"[^>]*>\s*ZZ 시험 소식\s*<\/div>/);
  assert.match(html, /본문의 <strong>굵은 글씨<\/strong>/);
  assert.ok(textOf(html).includes('2099.01.01 수상'));
});

test('구성원: 사진이 없으면 빈 자리 표시가 나오고, 직책의 / 는 줄바꿈이 된다', () => {
  const html = site.page('/team/');
  const card = html.slice(html.lastIndexOf('<div class="member"', html.indexOf('ZZ시험')), html.indexOf('ZZ시험'));
  assert.match(card, /class="photo placeholder"/);
  assert.match(html, /첫째 줄\s*<br>\s*둘째 줄/);
  assert.match(html, /<h2 id="alumni"[^>]*>Alumni<\/h2>/, '졸업생이 생기면 Alumni 구분이 나타납니다');
});

test('구성원: 퇴사로 표시하면 이름·직책·이메일·사진이 배포본 어디에도 없고, 표시를 끄면 나온다', () => {
  const files = fs.readdirSync(site.dist, { recursive: true });
  const text = files.filter((f) => /\.(html|xml|json|txt)$/.test(f)).map((f) => fs.readFileSync(path.join(site.dist, f), 'utf8')).join('\n');
  for (const s of ['ZZ퇴사', 'ZZ Left Role', 'zz-left']) assert.ok(!text.includes(s), `퇴사한 구성원의 정보가 나왔습니다: ${s}`);
  assert.deepEqual(files.filter((f) => f.includes('zz-left')), [], '퇴사한 구성원의 사진 파일이 배포본에 있습니다');
  assert.ok(site.page('/team/').includes('ZZ재직'));
  assert.ok(site.page('/team/').includes('zz-stay-photo'), '재직 중인 구성원의 사진이 없습니다');
});
