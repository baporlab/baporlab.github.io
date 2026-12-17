import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { schemas } from './content.schemas.ts';

const files = (dir: string, pattern = '**/*.{yml,yaml}') => glob({ pattern, base: `./src/content/${dir}` });

export const collections = {
  publications: defineCollection({ loader: files('publications'), schema: schemas.publications }),
  news: defineCollection({ loader: files('news', '**/*.md'), schema: schemas.news }),
  members: defineCollection({ loader: files('members'), schema: schemas.members }),
  research: defineCollection({ loader: files('research'), schema: schemas.research }),
  // 설정은 파일마다 틀이 달라 따로 읽습니다.
  home: defineCollection({ loader: files('settings', 'home.{yml,yaml}'), schema: schemas.home }),
  site: defineCollection({ loader: files('settings', 'site.{yml,yaml}'), schema: schemas.site }),
};
