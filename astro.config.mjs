// @ts-check
import { defineConfig } from 'astro/config';
import devAdmin from './scripts/dev-admin.mjs';
import unusedImages from './scripts/unused-images.mjs';

export default defineConfig({
  site: 'https://baporlab.github.io',
  trailingSlash: 'ignore',
  // 개발용 관리 화면(/admin-dev/): 개발 서버에서만 열리고 배포본에는 들어가지 않습니다.
  // 쓰지 않는 이미지 원본(예: 퇴사로 표시한 구성원의 사진)은 빌드가 끝난 뒤 배포본에서 지웁니다.
  integrations: [devAdmin(), unusedImages()],
});
