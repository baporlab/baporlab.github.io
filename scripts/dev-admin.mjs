// 개발용 관리 화면: 개발 서버(npm run dev)에서만 열리는 http://localhost:4321/admin-dev/
//
// 실제 관리 화면(/admin)과 같은 입력 화면을, 로그인 없이 내 컴퓨터의 작업 폴더 파일만 고치도록 엽니다.
//   - 칸과 메뉴는 public/admin/config.yml 하나를 같이 씁니다. 저장소 연결(backend)만 아래 값으로 바꿉니다.
//   - 여기서 새로 만든 글은 파일 이름 끝에 -dev가 붙어 git에 올라가지 않습니다(.gitignore, src/lib/dev-content.mjs).
//     이미 있는 글을 고치면 이름은 그대로이므로, 실제 내용 파일은 고친 뒤 되돌려야 합니다.
//   - 실제 저장소 이름·로그인 서비스 주소를 빼고, 브라우저가 GitHub에 접속하지 못하게(CSP) 해서
//     여기서는 GitHub 로그인도 GitHub 저장(커밋)도 할 수 없습니다.
//   - 개발 서버의 요청 처리기로만 붙으므로 배포본(dist)에는 파일이 생기지 않습니다(tests/dev-admin.test.mjs가 검사).
// 쓰는 법은 README "3-2. 로컬 실행과 개발용 관리 화면" 참고.
import fs from 'node:fs';
import path from 'node:path';
import { parse, stringify } from 'yaml';

export const DEV_ADMIN_PATH = '/admin-dev';
/** 실제로 없는 저장소 이름. GitHub 이름은 밑줄로 시작할 수 없어 실제 저장소와 겹치지 않습니다. */
export const DEV_ADMIN_BACKEND = Object.freeze({ name: 'github', repo: '_local/baporlab.github.io', auth_methods: ['token'] });

// Sveltia CMS 공식 문서의 기본 정책에서 GitHub 주소(api.github.com)만 일부러 뺐습니다.
// connect-src에 없는 곳으로는 브라우저가 요청을 보내지 않으므로, 토큰을 넣어도 GitHub에 닿지 않습니다.
// Crossref(api.crossref.org)는 논문 저장 때 DOI로 정보를 채우는 doi-autofill.js가 씁니다.
export const DEV_ADMIN_CSP = [
  "default-src 'none'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' https://cdn.jsdelivr.net",
  "img-src 'self' blob: data:",
  'media-src blob:',
  'frame-src blob:',
  "script-src 'self' https://unpkg.com",
  "connect-src 'self' blob: data: https://unpkg.com https://api.crossref.org",
  'manifest-src blob:',
].join('; ');

/** 새 글 파일 이름 끝에 붙이는 말. 이 이름의 내용 파일은 git에 올라가지 않습니다. */
export const DEV_SLUG_SUFFIX = '-dev';

/**
 * 실제 관리 화면 설정(yml 글자)에서 저장소 연결을 바꾸고, 새 글 파일 이름(slug) 끝에 -dev를 붙인 개발용 설정(yml 글자)을 만듭니다.
 * 사이트 설정처럼 파일이 정해진 메뉴(files)는 이름이 바뀌지 않습니다.
 */
export function devAdminConfig(/** @type {string} */ realConfigYaml) {
  const config = parse(realConfigYaml);
  config.backend = { ...DEV_ADMIN_BACKEND, auth_methods: [...DEV_ADMIN_BACKEND.auth_methods] };
  for (const c of config.collections ?? []) {
    if (c.folder && typeof c.slug === 'string' && !c.slug.endsWith(DEV_SLUG_SUFFIX)) c.slug += DEV_SLUG_SUFFIX;
  }
  return `# 개발용 설정: public/admin/config.yml에서 backend를 바꾸고 새 글 이름 끝에 -dev를 붙여 만든 것입니다(scripts/dev-admin.mjs).\n${stringify(config)}`;
}

/** 실제 관리 화면 HTML에 접속 제한(CSP)과 "개발용" 표시를 더합니다. CMS 스크립트 주소(버전)는 그대로 씁니다. */
export function devAdminHtml(/** @type {string} */ realHtml) {
  const csp = `<meta http-equiv="Content-Security-Policy" content="${DEV_ADMIN_CSP}" />`;
  const html = realHtml.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    ${csp}`).replace(/<title>([^<]*)<\/title>/, '<title>[개발용] $1 (내 컴퓨터 파일만 고침)</title>');
  if (!html.includes(csp)) throw new Error('public/admin/index.html의 모양이 바뀌어 개발용 화면에 접속 제한을 넣지 못했습니다.');
  return html;
}

/**
 * 개발 서버의 요청 처리기. /admin-dev, /admin-dev/, /admin-dev/index.html, /admin-dev/config.yml과
 * 관리 화면이 함께 쓰는 스크립트(public/admin/의 *.js, 예: /admin-dev/doi-autofill.js)만 응답합니다.
 * HTML은 가공 없이 그대로 보냅니다. Vite의 자동 새로고침이 붙으면 CMS가 저장하는 도중 화면이 새로고침될 수 있습니다.
 * @param {string} root 저장소 맨 위 폴더
 */
export function devAdminMiddleware(root) {
  const read = (/** @type {string} */ file) => fs.readFileSync(path.join(root, 'public/admin', file), 'utf8');
  return (/** @type {import('node:http').IncomingMessage} */ req, /** @type {import('node:http').ServerResponse} */ res, /** @type {() => void} */ next) => {
    const url = (req.url ?? '').split('?')[0];
    if (url !== DEV_ADMIN_PATH && !url.startsWith(`${DEV_ADMIN_PATH}/`)) return next();
    const send = (/** @type {string} */ type, /** @type {string} */ body) => {
      res.writeHead(200, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store', 'Content-Security-Policy': DEV_ADMIN_CSP });
      res.end(body);
    };
    try {
      if (url === DEV_ADMIN_PATH) {
        // /admin-dev 로 열면 CMS가 설정 파일 위치를 헷갈리지 않게 /admin-dev/ 로 보냅니다.
        res.writeHead(302, { Location: `${DEV_ADMIN_PATH}/` });
        return res.end();
      }
      if (url === `${DEV_ADMIN_PATH}/` || url === `${DEV_ADMIN_PATH}/index.html`) return send('text/html', devAdminHtml(read('index.html')));
      if (url === `${DEV_ADMIN_PATH}/config.yml`) return send('text/yaml', devAdminConfig(read('config.yml')));
      // 하위 폴더나 ../ 는 받지 않습니다(이름 모양으로 거름).
      const script = url.slice(DEV_ADMIN_PATH.length + 1);
      if (/^[\w-]+\.js$/.test(script) && fs.existsSync(path.join(root, 'public/admin', script))) return send('text/javascript', read(script));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(`개발용 관리 화면을 만들지 못했습니다: ${e instanceof Error ? e.message : e}`);
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('개발용 관리 화면에 없는 주소입니다.');
  };
}

/** Astro에 붙이는 부분. 개발 서버가 뜰 때만 실행되는 hook 하나만 씁니다(빌드에는 관여하지 않음). */
export default function devAdmin() {
  return {
    name: 'baporlab-dev-admin',
    hooks: {
      /** @param {{ server: import('vite').ViteDevServer }} options */
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(devAdminMiddleware(server.config.root));
      },
    },
  };
}
