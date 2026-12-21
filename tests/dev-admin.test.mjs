// 기능: 개발용 관리 화면(/admin-dev/, scripts/dev-admin.mjs) — 로그인 없이 내 컴퓨터 파일만 고치는 화면
// 지켜야 할 것: 여기서는 GitHub 로그인·저장이 안 되고, 배포본에는 들어가지 않으며, 실제 관리 화면 설정은 그대로다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { parse } from 'yaml';
import devAdmin, { DEV_ADMIN_BACKEND, DEV_ADMIN_CSP, DEV_ADMIN_PATH, DEV_SLUG_SUFFIX, devAdminConfig, devAdminHtml, devAdminMiddleware } from '../scripts/dev-admin.mjs';
import { isDevContent } from '../src/lib/dev-content.mjs';
import { ROOT, buildSite, cms, removeSite, tags } from './helpers.mjs';

const realYaml = fs.readFileSync(path.join(ROOT, 'public/admin/config.yml'), 'utf8');
const realHtml = fs.readFileSync(path.join(ROOT, 'public/admin/index.html'), 'utf8');
const dev = parse(devAdminConfig(realYaml));

let server;
let base;
before(async () => {
  const handle = devAdminMiddleware(ROOT);
  server = http.createServer((req, res) => handle(req, res, () => res.writeHead(418).end('next')));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server?.close());

test('실제 관리 화면: 로그인·저장 설정이 그대로다 (실제 저장소, master, 아이디·비밀번호 로그인)', () => {
  assert.equal(cms.backend.name, 'github');
  assert.equal(cms.backend.repo, 'baporlab/baporlab.github.io');
  assert.equal(cms.backend.branch, 'master');
  assert.equal(cms.backend.auth_type, 'additions');
  assert.match(cms.backend.base_url, /^https:\/\//);
  assert.doesNotMatch(realHtml, /Content-Security-Policy|admin-dev/);
});

test('개발용 설정: 저장소 연결에 실제 저장소 이름·로그인 서비스 주소·브랜치가 없다', () => {
  assert.deepEqual(dev.backend, { name: 'github', repo: '_local/baporlab.github.io', auth_methods: ['token'] });
  assert.deepEqual(dev.backend, { ...DEV_ADMIN_BACKEND });
  const text = devAdminConfig(realYaml);
  assert.ok(!text.includes(cms.backend.repo), '실제 저장소 이름이 남아 있습니다');
  assert.ok(!text.includes(new URL(cms.backend.base_url).host), '로그인 서비스 주소가 남아 있습니다');
  assert.doesNotMatch(text, /auth_type|base_url|workers\.dev/);
  // GitHub 이름은 밑줄로 시작할 수 없으므로 이 이름의 저장소는 실제로 있을 수 없습니다.
  assert.match(dev.backend.repo, /^_/);
});

test('개발용 설정: 칸과 메뉴는 실제 관리 화면과 한 원본을 같이 쓴다 (새 글 이름의 -dev만 다름)', () => {
  const noSlug = (c) => Object.fromEntries(Object.entries(c).filter(([key]) => key !== 'slug'));
  const rest = (config) => ({ ...Object.fromEntries(Object.entries(config).filter(([key]) => key !== 'backend')), collections: config.collections.map(noSlug) });
  assert.deepEqual(rest(dev), rest(cms));
  assert.ok(dev.collections.length > 0);
});

test('개발용 설정: 새로 만드는 글은 파일 이름 끝에 -dev가 붙어 git에 올라가지 않는다', () => {
  const folders = cms.collections.filter((c) => c.folder && c.slug);
  assert.ok(folders.length >= 4);
  for (const c of folders) {
    const d = dev.collections.find((x) => x.name === c.name);
    assert.equal(d.slug, `${c.slug}${DEV_SLUG_SUFFIX}`, c.name);
    const file = `${c.folder}/2026-12-21-abc${DEV_SLUG_SUFFIX}.${c.extension ?? 'yml'}`;
    assert.ok(isDevContent(file), file);
  }
  // 파일이 정해진 메뉴(사이트 설정)는 그대로
  assert.deepEqual(dev.collections.find((c) => c.name === 'settings'), cms.collections.find((c) => c.name === 'settings'));
  // 이미 -dev인 설정을 다시 거쳐도 두 번 붙지 않음
  assert.equal(parse(devAdminConfig(devAdminConfig(realYaml))).collections.find((c) => c.name === 'news').slug, dev.collections.find((c) => c.name === 'news').slug);
  const ignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  assert.match(ignore, /^src\/content\/\*\*\/\*-dev\.\*$/m);
});

test('개발용 화면: 브라우저가 GitHub·로그인 서비스에 접속하지 못하게 막는다 (CSP)', () => {
  const html = devAdminHtml(realHtml);
  assert.ok(html.includes(`content="${DEV_ADMIN_CSP}"`));
  const connect = DEV_ADMIN_CSP.split('; ').find((d) => d.startsWith('connect-src'));
  // Crossref는 논문 저장 때 DOI로 빈 칸을 채우는 데 씁니다(public/admin/doi-autofill.js).
  assert.equal(connect, "connect-src 'self' blob: data: https://unpkg.com https://api.crossref.org");
  assert.doesNotMatch(DEV_ADMIN_CSP, /github|workers\.dev|netlify|\*/);
  assert.ok(DEV_ADMIN_CSP.startsWith("default-src 'none'"), '적지 않은 종류의 접속은 모두 막습니다');
});

test('개발용 화면: 실제 관리 화면과 같은 CMS 스크립트(같은 버전, 같은 integrity)를 쓰고, 제목에 개발용이라고 나온다', () => {
  const script = (html) => tags(html, 'script');
  const html = devAdminHtml(realHtml);
  assert.ok(script(realHtml)[0]?.src, '관리 화면에서 CMS 스크립트를 찾지 못했습니다');
  assert.deepEqual(script(html), script(realHtml));
  assert.match(html, /<title>\[개발용\]/);
});

test('개발 서버: /admin-dev 주소들에만 응답하고 나머지 요청은 건드리지 않는다', async () => {
  const get = (url) => fetch(base + url, { redirect: 'manual' });
  for (const url of [`${DEV_ADMIN_PATH}/`, `${DEV_ADMIN_PATH}/index.html`]) {
    const r = await get(url);
    assert.equal(r.status, 200, url);
    assert.match(r.headers.get('content-type'), /text\/html/);
    assert.equal(r.headers.get('content-security-policy'), DEV_ADMIN_CSP);
    assert.equal(await r.text(), devAdminHtml(realHtml));
  }
  // CMS는 설정 파일을 ?_=시각 을 붙여 요청합니다.
  const config = await get(`${DEV_ADMIN_PATH}/config.yml?_=1766000000000`);
  assert.equal(config.status, 200);
  assert.deepEqual(parse(await config.text()).backend, { ...DEV_ADMIN_BACKEND });
  const redirect = await get(DEV_ADMIN_PATH);
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.get('location'), `${DEV_ADMIN_PATH}/`);
  assert.equal((await get(`${DEV_ADMIN_PATH}/secret.txt`)).status, 404);
  // 관리 화면이 함께 쓰는 스크립트는 public/admin/의 파일 그대로 보냅니다.
  for (const name of ['doi-autofill.js', 'crossref.js']) {
    const r = await get(`${DEV_ADMIN_PATH}/${name}`);
    assert.equal(r.status, 200, name);
    assert.match(r.headers.get('content-type'), /text\/javascript/);
    assert.equal(r.headers.get('content-security-policy'), DEV_ADMIN_CSP);
    assert.equal(await r.text(), fs.readFileSync(path.join(ROOT, 'public/admin', name), 'utf8'));
  }
  for (const url of ['nope.js', 'sub/crossref.js', '..%2Fpackage.js', '.js']) assert.equal((await get(`${DEV_ADMIN_PATH}/${url}`)).status, 404, url);
  for (const url of ['/', '/admin/index.html', '/admin/config.yml', '/admin-device', '/vacancies/']) assert.equal((await get(url)).status, 418, `${url} 는 다음 처리기로 넘겨야 합니다`);
});

test('배포본: 개발용 관리 화면은 개발 서버에서만 붙는다 (빌드에 관여하는 hook이 없음)', () => {
  assert.deepEqual(Object.keys(devAdmin().hooks), ['astro:server:setup']);
  assert.equal(fs.existsSync(path.join(ROOT, 'public', DEV_ADMIN_PATH)), false, 'public/에 두면 실제 사이트에 실립니다');
  assert.equal(fs.existsSync(path.join(ROOT, 'src/pages', DEV_ADMIN_PATH)), false);
  assert.equal(fs.existsSync(path.join(ROOT, `src/pages${DEV_ADMIN_PATH}.astro`)), false);
});

test('배포본: 빌드 결과에 개발용 관리 화면과 그 설정이 들어 있지 않다', () => {
  const site = buildSite({});
  try {
    const all = fs.readdirSync(site.dist, { recursive: true }).map(String);
    assert.ok(all.includes(path.join('admin', 'config.yml')), '실제 관리 화면은 실려야 합니다');
    assert.deepEqual(all.filter((f) => f.includes('admin-dev')), []);
    for (const f of all.filter((x) => /\.(html|ya?ml|js|json|txt|xml)$/.test(x))) {
      const text = fs.readFileSync(path.join(site.dist, f), 'utf8');
      assert.ok(!text.includes(DEV_ADMIN_BACKEND.repo), `${f}에 개발용 저장소 이름이 있습니다`);
      assert.ok(!text.includes('admin-dev'), `${f}에 개발용 관리 화면 주소가 있습니다`);
    }
    assert.deepEqual(parse(fs.readFileSync(path.join(site.dist, 'admin/config.yml'), 'utf8')).backend, cms.backend);
  } finally {
    removeSite(site.root);
  }
});
