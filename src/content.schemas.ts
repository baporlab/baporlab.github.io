// 내용 파일(src/content/)의 틀. src/content.config.ts와 테스트가 함께 씁니다.
// 원칙: 관리 화면이 저장할 수 있는 내용은 이 틀을 반드시 통과해야 합니다.
//       그래서 여기서 "필수"인 칸은 관리 화면에서도 필수여야 합니다(tests/cms-config.test.mjs가 검사).
import { z } from 'astro/zod';
import { CATEGORY_LABEL, DEFAULT_CATEGORY, DEFAULT_POSITION, MEMBER_GROUPS, OPENING_POSITIONS, parsePublishAt } from './lib/rules.mjs';

// 값 목록은 src/lib/rules.mjs 한곳에서 가져옵니다.
const categories = Object.keys(CATEGORY_LABEL) as [keyof typeof CATEGORY_LABEL, ...(keyof typeof CATEGORY_LABEL)[]];
const positions = Object.keys(OPENING_POSITIONS) as [keyof typeof OPENING_POSITIONS, ...(keyof typeof OPENING_POSITIONS)[]];
type GroupKey = (typeof MEMBER_GROUPS)[number]['key'];
const groups = MEMBER_GROUPS.map((g) => g.key) as [GroupKey, ...GroupKey[]];

// 관리 화면은 비워 둔 칸을 빈 글자('')로, 손으로 쓴 파일은 빈 값(null)으로 남길 수 있습니다.
// 둘 다 "안 적음"으로 읽습니다. 이렇게 하지 않으면 날짜를 비운 논문 하나 때문에 사이트 전체가 만들어지지 않습니다.
const dropEmpty = (v: unknown) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== '' && x !== null))
    : v;
const entry = <T extends z.ZodRawShape>(shape: T) => z.preprocess(dropEmpty, z.object(shape));

/** 칸 목록. 테스트가 관리 화면 설정과 비교할 때 씁니다. */
export const shapes = {
  publications: {
    doi: z.string().min(1),
    title: z.string().optional(),
    authors: z.array(z.string()).optional().default([]),
    journal: z.string().optional(),
    date: z.coerce.date().optional(),
    news: z.boolean().optional().default(false),
    news_title: z.string().optional(),
  },

  news: {
    title: z.string().min(1),
    date: z.coerce.date(),
    category: z.enum(categories).default(DEFAULT_CATEGORY),
    link: z.string().optional(),
  },

  // 모집 공고 (src/content/openings/*.md, 내용은 파일 본문)
  openings: {
    title: z.string().min(1),
    summary: z.string().optional(), // 목록 카드에 보일 짧은 요약. 비우면 본문 첫 문단을 잘라 씀
    position: z.enum(positions).default(DEFAULT_POSITION),
    deadline: z.coerce.date().optional(), // 비우면 상시 모집
    // 게시 시작일(예약 게시). 비우면 바로 게시. 시간대가 없으면 한국 시간(src/lib/rules.mjs parsePublishAt)
    publish_at: z
      .union([z.string(), z.date()])
      .nullish()
      .refine((v) => parsePublishAt(v) !== null, '게시 시작일이 날짜·시각 모양이 아닙니다'),
    apply: z.string().optional(), // 예전 "지원 방법·연락처" 칸. 관리 화면에서 뺐고 사이트에 나오지 않음(예전 파일을 위해 받기만 함)
    published: z.boolean().optional().default(true),
  },

  members: {
    name: z.string().min(1),
    group: z.enum(groups),
    role: z.string().optional().default(''),
    photo: z.string().optional(),
    email: z.string().optional(),
    // 퇴사 표시. 켜면 사이트에 나오지 않고 파일(정보)은 남습니다. 칸이 없는 예전 파일은 "퇴사 아님"입니다.
    left: z.boolean().optional().default(false),
    // 예전 "표시 순서" 숫자. 이제 쓰지 않고(순서는 직책과 settings/team.yml로 정함), 남아 있는 파일을 위해 받기만 합니다.
    order: z.number().optional(),
  },

  research: {
    title: z.string().optional().default(''),
    image: z.string(),
    // 예전 "표시 순서" 숫자. 이제 쓰지 않고(순서는 settings/research_order.yml로 정함), 남아 있는 파일을 위해 받기만 합니다.
    order: z.number().optional(),
  },

  // 사이트 설정 → 홈 화면 (src/content/settings/home.yml)
  home: {
    headline: z.string().optional(),
    subheadline: z.string().optional(),
    intro: z.string().optional(),
    slides: z.array(z.object({ image: z.string() })).optional(),
  },

  // 사이트 설정 → 구성원 순서 (src/content/settings/team.yml). 구성원 파일 이름을 같은 직책 안에서 보일 순서대로
  team: {
    order: z.array(z.string()).optional().default([]),
  },

  // 사이트 설정 → 연구 이미지 순서 (src/content/settings/research_order.yml). 연구 이미지 파일 이름을 보일 순서대로
  research_order: {
    order: z.array(z.string()).optional().default([]),
  },

  // 사이트 설정 → 연락처·채용 안내 (src/content/settings/site.yml)
  site: {
    name: z.string().optional(),
    address: z.string().optional(),
    email: z.string().optional(),
    vacancies: z.string().optional(),
  },
};

/** 내용 파일 하나가 통과해야 하는 틀 */
export const schemas = {
  publications: entry(shapes.publications),
  news: entry(shapes.news),
  openings: entry(shapes.openings),
  members: entry(shapes.members),
  research: entry(shapes.research),
  home: entry(shapes.home),
  team: entry(shapes.team),
  research_order: entry(shapes.research_order),
  site: entry(shapes.site),
};
