// 코드 검사(ESLint) 설정. 실행: npm run lint
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  // public/은 그대로 내보내는 파일이라 검사하지 않고, 관리 화면에 직접 쓴 스크립트(public/admin/*.js)만 검사합니다.
  { ignores: ['dist/', '.astro/', 'node_modules/', 'workers/*/node_modules/', 'workers/*/.wrangler/', 'public/*', '!public/admin/', 'public/admin/*', '!public/admin/*.js'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    // Node에서 도는 스크립트와 테스트
    files: ['scripts/**/*.mjs', 'tests/**/*.mjs', '*.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    // Cloudflare Worker(뉴스 링크 요약 서버). 브라우저와 같은 fetch·Request·Response를 씁니다.
    files: ['workers/**/*.js'],
    languageOptions: { globals: { ...globals.serviceworker, console: 'readonly' } },
  },
  {
    // 관리 화면에서 도는 스크립트 (crossref.js는 Node의 scripts/fill-doi.mjs도 불러 씀)
    files: ['public/admin/*.js'],
    languageOptions: { globals: globals.browser },
  },
);
