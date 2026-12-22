// 기능: Google Analytics(GA4) — 측정 ID가 있고 배포 빌드일 때만 모든 공개 페이지 <head>에 넣고, 관리 화면과 내 컴퓨터 빌드에는 넣지 않는다. footer 안내 문구는 측정 ID가 있을 때만 보인다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { GA_CONFIG, GA_ID_PATTERN, GA_MEASUREMENT_ID, analyticsId, showAnalyticsNotice } from '../src/lib/analytics.mjs';
import { devAdminHtml } from '../scripts/dev-admin.mjs';
import { ROOT, buildSite, removeSite } from './helpers.mjs';

const ID = 'G-TEST12345';
const CI = { GITHUB_ACTIONS: 'true' };

test('측정 ID: 비우거나 G-로 시작하는 모양이 아니면 넣지 않는다', () => {
  assert.ok(GA_MEASUREMENT_ID === '' || GA_ID_PATTERN.test(GA_MEASUREMENT_ID), `측정 ID 모양이 틀렸습니다: ${GA_MEASUREMENT_ID}`);
  assert.equal(analyticsId({ prod: true, env: { ...CI, GA_MEASUREMENT_ID: '' } }), '');
  for (const bad of ['UA-12345-1', 'g-abc123', 'G-12', 'G-ABC 123', '<script>']) assert.equal(analyticsId({ prod: true, env: { ...CI, GA_MEASUREMENT_ID: bad } }), '', bad);
  assert.equal(analyticsId({ prod: true, env: { ...CI, GA_MEASUREMENT_ID: ` ${ID} ` } }), ID);
});

test('측정 ID: GitHub Actions 배포 빌드에만 넣고, 개발 서버·내 컴퓨터 빌드에는 넣지 않는다 (ANALYTICS=1이면 확인용으로 넣음)', () => {
  assert.equal(analyticsId({ prod: true, env: { GA_MEASUREMENT_ID: ID } }), '');
  assert.equal(analyticsId({ prod: false, env: { ...CI, GA_MEASUREMENT_ID: ID } }), '', '개발 서버');
  assert.equal(analyticsId({ prod: true, env: { ANALYTICS: '1', GA_MEASUREMENT_ID: ID } }), ID);
});

test('개인정보: 광고용 Google 신호와 광고 맞춤 설정을 끈다', () => {
  assert.deepEqual(GA_CONFIG, { allow_google_signals: false, allow_ad_personalization_signals: false });
});

test('관리 화면(/admin, /admin-dev)에는 추적 코드가 없다', () => {
  const admin = fs.readFileSync(path.join(ROOT, 'public/admin/index.html'), 'utf8');
  for (const html of [admin, devAdminHtml(admin)]) assert.doesNotMatch(html, /googletagmanager|gtag/);
});

let withId;
let withoutId;
let emptyId;
before(() => {
  withId = buildSite({}, { ...CI, GA_MEASUREMENT_ID: ID });
  withoutId = buildSite({}, { GA_MEASUREMENT_ID: ID });
  emptyId = buildSite({}, { ...CI, GA_MEASUREMENT_ID: '' });
});
after(() => {
  if (withId) removeSite(withId.root);
  if (withoutId) removeSite(withoutId.root);
  if (emptyId) removeSite(emptyId.root);
});

// public/에 그대로 둔 파일(관리 화면, 옛 주소 넘기기 allnews.html, Search Console 확인 파일)은 페이지 틀을 쓰지 않으므로 뺍니다.
const isStatic = (file) => fs.existsSync(path.join(ROOT, 'public', file));
const htmlFiles = (dist) => fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => ({ file: f, html: fs.readFileSync(path.join(dist, f), 'utf8') }));

test('배포 빌드: 공개 페이지마다 <head>에 추적 코드가 한 번 들어가고, 설정이 맞다', () => {
  const pages = htmlFiles(withId.dist).filter(({ file }) => !isStatic(file));
  assert.ok(pages.length >= 7, '공개 페이지를 찾지 못했습니다');
  for (const { file, html } of pages) {
    const head = html.slice(0, html.indexOf('</head>'));
    assert.equal(head.split(`https://www.googletagmanager.com/gtag/js?id=${ID}`).length - 1, 1, `${file}: 추적 코드가 한 번이 아닙니다`);
    assert.match(head, /gtag\('config', gaId, config\)/, file);
    assert.match(head, /"allow_google_signals":false/, file);
    assert.match(head, /"allow_ad_personalization_signals":false/, file);
    assert.doesNotMatch(html.slice(html.indexOf('</head>')), /googletagmanager/, `${file}: <body>에 추적 코드가 있습니다`);
  }
  for (const { file, html } of htmlFiles(withId.dist).filter(({ file }) => isStatic(file))) assert.doesNotMatch(html, /googletagmanager/, file);
});

test('내 컴퓨터 빌드: 측정 ID가 있어도 어느 페이지에도 넣지 않는다', () => {
  for (const { file, html } of htmlFiles(withoutId.dist)) assert.doesNotMatch(html, /googletagmanager|gtag\(/, file);
});

// 실제 내용(뉴스·공고)에 같은 문구가 들어 있어도 실패하지 않게, 문구가 아니라 안내 줄의 class로 찾습니다.
const notices = (html) => html.match(/<p class="[^"]*\bfooter-note\b[^"]*"[^>]*>[^<]*<\/p>/g) ?? [];

test('안내 문구: 측정 ID가 있으면 공개 페이지마다 footer에 한 번 나오고(내 컴퓨터 빌드 포함), 관리 화면에는 없다', () => {
  assert.equal(showAnalyticsNotice({ GA_MEASUREMENT_ID: ID }), true);
  for (const { dist } of [withId, withoutId]) {
    for (const { file, html } of htmlFiles(dist)) {
      const footer = html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0] ?? '';
      assert.equal(notices(footer).length, isStatic(file) ? 0 : 1, `${file}: footer 안내 문구 수가 다릅니다`);
      assert.equal(notices(html).length, notices(footer).length, `${file}: footer 밖에 안내 문구가 있습니다`);
      for (const notice of notices(footer)) assert.match(notice, /Google Analytics/, file);
    }
  }
});

test('안내 문구: 측정 ID를 비우면 추적 코드와 안내 문구가 모두 사라진다', () => {
  assert.equal(showAnalyticsNotice({ GA_MEASUREMENT_ID: '' }), false);
  for (const { file, html } of htmlFiles(emptyId.dist)) {
    assert.doesNotMatch(html, /googletagmanager/, file);
    assert.equal(notices(html).length, 0, `${file}: 안내 문구가 남아 있습니다`);
  }
});
