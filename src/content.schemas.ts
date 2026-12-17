// 내용 파일(src/content/)의 틀. src/content.config.ts와 테스트가 함께 씁니다.
// 원칙: 관리 화면이 저장할 수 있는 내용은 이 틀을 반드시 통과해야 합니다.
//       그래서 여기서 "필수"인 칸은 관리 화면에서도 필수여야 합니다(tests/cms-config.test.mjs가 검사).
import { z } from 'astro/zod';
import { CATEGORY_LABEL, DEFAULT_CATEGORY, DEFAULT_ORDER, MEMBER_GROUPS } from './lib/rules.mjs';

// 값 목록은 src/lib/rules.mjs 한곳에서 가져옵니다.
const categories = Object.keys(CATEGORY_LABEL) as [keyof typeof CATEGORY_LABEL, ...(keyof typeof CATEGORY_LABEL)[]];
type GroupKey = (typeof MEMBER_GROUPS)[number]['key'];
const groups = MEMBER_GROUPS.map((g) => g.key) as [GroupKey, ...GroupKey[]];

export const schemas = {
  publications: z.object({
    doi: z.string().min(1),
    title: z.string().optional(),
    authors: z.array(z.string()).optional().default([]),
    journal: z.string().optional(),
    date: z.coerce.date().optional(),
    news: z.boolean().optional().default(false),
    news_title: z.string().optional(),
  }),

  news: z.object({
    title: z.string().min(1),
    date: z.coerce.date(),
    category: z.enum(categories).default(DEFAULT_CATEGORY),
    link: z.string().optional(),
  }),

  members: z.object({
    name: z.string().min(1),
    group: z.enum(groups),
    role: z.string().optional().default(''),
    photo: z.string().optional(),
    email: z.string().optional(),
    order: z.number().optional().default(DEFAULT_ORDER),
  }),

  research: z.object({
    title: z.string().optional().default(''),
    image: z.string(),
    order: z.number().optional().default(DEFAULT_ORDER),
  }),

  // 사이트 설정 → 홈 화면 (src/content/settings/home.yml)
  home: z.object({
    headline: z.string().optional(),
    subheadline: z.string().optional(),
    intro: z.string().optional(),
    slides: z.array(z.object({ image: z.string() })).optional(),
  }),

  // 사이트 설정 → 연락처·채용 안내 (src/content/settings/site.yml)
  site: z.object({
    name: z.string().optional(),
    address: z.string().optional(),
    email: z.string().optional(),
    vacancies: z.string().optional(),
  }),
};
