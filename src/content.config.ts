import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { schemas } from './content.schemas.ts';
import { DEV_CONTENT_GLOB, hideDevContent } from './lib/dev-content.mjs';

// 이름 끝이 -dev인 시험용 파일은 npm run verify 때만 뺍니다(src/lib/dev-content.mjs).
const files = (dir: string, pattern = '**/*.{yml,yaml}') =>
  glob({ pattern: hideDevContent() ? [pattern, DEV_CONTENT_GLOB] : pattern, base: `./src/content/${dir}` });

export const collections = {
  publications: defineCollection({ loader: files('publications'), schema: schemas.publications }),
  news: defineCollection({ loader: files('news', '**/*.md'), schema: schemas.news }),
  members: defineCollection({ loader: files('members'), schema: schemas.members }),
  research: defineCollection({ loader: files('research'), schema: schemas.research }),
  // 모집 공고(src/content/openings)는 여기에 없습니다. 한 건도 없을 때가 흔한데, 컬렉션은 비어 있으면
  // 빌드할 때마다 경고를 내기 때문에 src/lib/data.ts의 getOpenings가 파일을 직접 읽습니다(틀은 같은 schemas.openings).
  // 설정은 파일마다 틀이 달라 따로 읽습니다.
  home: defineCollection({ loader: files('settings', 'home.{yml,yaml}'), schema: schemas.home }),
  site: defineCollection({ loader: files('settings', 'site.{yml,yaml}'), schema: schemas.site }),
  team: defineCollection({ loader: files('settings', 'team.{yml,yaml}'), schema: schemas.team }),
  research_order: defineCollection({ loader: files('settings', 'research_order.{yml,yaml}'), schema: schemas.research_order }),
};
