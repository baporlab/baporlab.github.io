// @ts-check
import { defineConfig } from 'astro/config';
import devAdmin from './scripts/dev-admin.mjs';

export default defineConfig({
  site: 'https://baporlab.github.io',
  trailingSlash: 'ignore',
  // 개발용 관리 화면(/admin-dev/): 개발 서버에서만 열리고 배포본에는 들어가지 않습니다.
  integrations: [devAdmin()],
});
