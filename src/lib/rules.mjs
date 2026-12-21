// 여러 곳에서 함께 쓰는 규칙을 한곳에 모았습니다.
// 사이트 코드(src/), 내용 틀(src/content.config.ts), 검사·자동 입력 스크립트(scripts/)가 모두 여기서 가져갑니다.
// 관리 화면 설정(public/admin/config.yml)은 이 파일을 불러올 수 없어서,
// tests/cms-config.test.mjs가 두 곳이 같은지 검사합니다. 여기를 고치면 config.yml도 함께 고칩니다.

// ───────── DOI ─────────

/** 주소(https://doi.org/…)나 "doi:" 머리말을 떼고 DOI만 남깁니다. 대소문자는 그대로 둡니다. */
export const normalizeDoi = (/** @type {unknown} */ doi) =>
  String(doi ?? '')
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .trim();

/** 정리한 DOI가 맞는 모양인지 (10.으로 시작) */
export const DOI_PATTERN = /^10\.\d{4,9}\/\S+$/;
export const isDoi = (/** @type {unknown} */ doi) => DOI_PATTERN.test(normalizeDoi(doi));

/** 같은 논문인지 비교할 때 쓰는 값 (DOI는 대소문자를 가리지 않습니다) */
export const doiKey = (/** @type {unknown} */ doi) => normalizeDoi(doi).toLowerCase();

export const doiUrl = (/** @type {unknown} */ doi) => `https://doi.org/${normalizeDoi(doi)}`;

/**
 * 같은 DOI(대소문자·주소 형태 무시)의 논문은 하나만 남깁니다. 제목이 있는 쪽을, 둘 다 있으면 앞의 것을 남기고 순서는 그대로 둡니다.
 * 관리 화면은 글자가 똑같은 DOI만 막으므로, 형태만 다른 중복이 저장되어도 사이트에 두 번 나오지 않게 합니다.
 * @template {{ doi?: unknown, title?: unknown }} T
 * @param {T[]} items
 * @returns {T[]}
 */
export function uniqueByDoi(items) {
  /** @type {Map<string, T>} */
  const kept = new Map();
  for (const item of items) {
    const key = doiKey(item.doi);
    const prev = kept.get(key);
    if (!prev || (!prev.title && item.title)) kept.set(key, item);
  }
  return [...kept.values()];
}

// ───────── 논문 파일 ─────────

/** 논문 파일에 쓰는 칸과 그 순서 */
export const PUBLICATION_FIELDS = /** @type {const} */ (['doi', 'title', 'authors', 'journal', 'date', 'news', 'news_title']);

/** 비어 있으면 Crossref에서 채우는 칸 */
export const AUTOFILL_FIELDS = /** @type {const} */ (['title', 'authors', 'journal', 'date']);

// ───────── 뉴스 분류 ─────────

/** 분류 값 → 화면에 보이는 이름 */
export const CATEGORY_LABEL = /** @type {const} */ ({
  publication: '논문',
  project: '과제',
  award: '수상',
  members: '구성원',
  presentation: '발표',
  etc: '소식',
});
export const DEFAULT_CATEGORY = 'etc';
/** 홈 화면 News에 보이는 소식 수 */
export const HOME_NEWS_COUNT = 8;

// ───────── 구성원 구분 ─────────

/** Team 페이지에 이 순서로 나옵니다. */
export const MEMBER_GROUPS = /** @type {const} */ ([
  { key: 'professor', label: 'Professor' },
  { key: 'researcher', label: 'Researcher' },
  { key: 'staff', label: 'Staff' },
  { key: 'alumni', label: 'Alumni' },
]);

// ───────── 구성원 순서 ─────────

/**
 * 직책 등급. 구성원은 구분(교수·연구원·학생·행정·졸업생) 안에서 이 순서로 자동 정렬됩니다.
 * 직책 글자(영어·한국어)를 위에서부터 맞춰 보고 처음 맞는 등급을 씁니다. 어디에도 안 맞으면 "연구원·기타".
 * 같은 등급 안의 순서는 사이트 설정 → 구성원 순서(src/content/settings/team.yml)에서 끌어서 정합니다.
 * 박사후연구원과 연구교수는 한 등급이라 둘 사이 순서도 끌어서 정합니다("교수"보다 먼저 맞춰 봅니다).
 */
export const ROLE_RANKS = /** @type {const} */ ([
  { rank: 1, label: '박사후연구원·연구교수', pattern: /post-?doc|research\s+professor|박사후|연구\s*교수/i },
  { rank: 0, label: '교수', pattern: /professor|director|교수|소장|단장/i },
  { rank: 2, label: '박사과정', pattern: /ph\.?\s*d\.?\s*(student|candidate|course)|박사\s*과정|석박\s*통합/i },
  { rank: 3, label: '석사과정', pattern: /m\.?\s*s\.?\s*(student|candidate|course)|master|석사\s*과정/i },
  { rank: 4, label: '학부생·인턴', pattern: /undergrad|bachelor|b\.?\s*s\.?\s*student|intern|학부|인턴/i },
  { rank: 6, label: '행정', pattern: /administrat|secretary|staff|행정|비서/i },
]);
/** 어느 등급에도 맞지 않는 직책(Researcher 등)의 등급 */
export const OTHER_ROLE_RANK = 5;

export const roleRank = (/** @type {unknown} */ role) =>
  ROLE_RANKS.find((r) => r.pattern.test(String(role ?? '')))?.rank ?? OTHER_ROLE_RANK;

/**
 * 구성원을 직책 등급 순으로, 같은 등급 안에서는 순서 목록(order: 파일 이름 목록) 순으로 늘어놓습니다.
 * 목록에 없는 사람(새로 추가한 구성원)은 같은 등급의 끝에 이름 순으로 붙습니다.
 * @template {{ id: string, name: string, role?: string }} T
 * @param {T[]} members
 * @param {readonly string[]} [order]
 * @returns {T[]}
 */
export function sortMembers(members, order = []) {
  const place = placeIn(order);
  return [...members].sort(
    (a, b) => roleRank(a.role) - roleRank(b.role) || place(a) - place(b) || a.name.localeCompare(b.name, 'ko'),
  );
}

/**
 * 순서 목록(파일 이름 목록)에서의 자리를 알려 주는 함수를 만듭니다.
 * 같은 이름이 두 번 있으면 앞의 자리를 쓰고, 목록에 없으면 Infinity(맨 끝)입니다.
 * @param {readonly string[]} order
 * @returns {(item: { id: string }) => number}
 */
function placeIn(order) {
  const at = new Map();
  order.forEach((id, i) => at.has(id) || at.set(id, i));
  return (item) => at.get(item.id) ?? Infinity;
}

// ───────── 연구 이미지 순서 ─────────

/**
 * 연구 이미지를 순서 목록(order: 파일 이름 목록, 사이트 설정 → 연구 이미지 순서) 순으로 늘어놓습니다.
 * 목록에 없는 그림(새로 올린 것)은 맨 끝에 설명 순으로 붙습니다.
 * @template {{ id: string, title: string }} T
 * @param {T[]} items
 * @param {readonly string[]} [order]
 * @returns {T[]}
 */
export function sortResearch(items, order = []) {
  const place = placeIn(order);
  return [...items].sort((a, b) => place(a) - place(b) || a.title.localeCompare(b.title, 'ko') || a.id.localeCompare(b.id));
}

// ───────── 모집 공고 (Join us) ─────────

/** 모집 분야. 관리 화면의 선택지와 같아야 합니다. */
export const OPENING_POSITIONS = /** @type {const} */ ({
  postdoc: '박사후연구원',
  graduate: '대학원생',
  researcher: '연구원',
  intern: '인턴',
  etc: '기타',
});
export const DEFAULT_POSITION = 'etc';

/**
 * 한국 시간으로 오늘 날짜(YYYY-MM-DD). 방문자가 어느 나라에 있든 한국 날짜로 마감을 따집니다.
 * @param {Date} [now]
 */
export function todayInKorea(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (/** @type {string} */ type) => parts.find((p) => p.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/**
 * 마감된 공고인가. 마감일 당일(한국 시간 자정 전)까지는 모집 중이고, 마감일이 없으면 상시 모집입니다.
 * @param {string | undefined | null} deadline YYYY-MM-DD
 * @param {string} today YYYY-MM-DD
 */
export function isClosed(deadline, today) {
  return Boolean(deadline) && /** @type {string} */ (deadline) < today;
}

const PUBLISH_AT = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i;

/**
 * 공고의 게시 시작일(관리 화면 "게시 시작일") → 그 순간(Date).
 * - 시간대가 적혀 있으면(+09:00, Z) 그대로, 없으면 한국 시간으로 봅니다. 날짜만 있으면 그날 0시(한국 시간)입니다.
 * - 비어 있으면 undefined(바로 게시), 날짜 모양이 아니거나 달력에 없는 날·시각이면 null입니다.
 * @param {unknown} value
 * @returns {Date | null | undefined}
 */
export function parsePublishAt(value) {
  if (value == null || value === '') return undefined;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const m = String(value).trim().match(PUBLISH_AT);
  if (!m) return null;
  const [, y, mo, d, h = '00', mi = '00', s = '00', tz] = m;
  if (!(Number(mo) >= 1 && Number(mo) <= 12 && Number(d) >= 1 && Number(d) <= new Date(Date.UTC(Number(y), Number(mo), 0)).getUTCDate())) return null;
  if (Number(h) > 23 || Number(mi) > 59 || Number(s) > 59) return null;
  const zone = !tz ? '+09:00' : tz.toUpperCase() === 'Z' ? 'Z' : tz.includes(':') ? tz : `${tz.slice(0, 3)}:${tz.slice(3)}`;
  const date = new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}${zone}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * 아직 게시 시작 전인 공고인가(예약 게시). 이런 공고는 빌드 결과 어디에도 넣지 않습니다.
 * @param {Date | null | undefined} publishAt parsePublishAt의 결과
 * @param {Date} now
 */
export function isScheduled(publishAt, now) {
  return publishAt instanceof Date && publishAt.getTime() > now.getTime();
}

/**
 * 공고의 게시일(YYYY-MM-DD, 한국 날짜): 게시 시작일이 있으면 그 날, 없으면 파일 이름 앞의 날짜(관리 화면이 만든 날).
 * 둘 다 없으면 undefined(게시일을 보이지 않음).
 * @param {Date | null | undefined} publishAt
 * @param {string} id 파일 이름(확장자 뺀 것)
 */
export function postedDate(publishAt, id) {
  if (publishAt instanceof Date) return todayInKorea(publishAt);
  const m = id.match(/^(\d{4})-(\d{2})-(\d{2})(?!\d)/);
  if (!m) return undefined;
  const day = `${m[1]}-${m[2]}-${m[3]}`;
  return parsePublishAt(day) ? day : undefined;
}

// ───────── 이미지 ─────────

/** 내용 파일에는 이미지를 "/images/team/kim.jpg"처럼 적습니다(관리 화면이 이렇게 저장합니다). */
export const IMAGE_URL_PREFIX = '/images/';
/** 실제 파일은 이 폴더에 있습니다. 여기 있는 이미지는 빌드할 때 화면 크기에 맞는 작은 파일로 만들어집니다. */
export const IMAGE_DIR = 'src/assets/images/';
/** 작게 만들 수 있는 형식. 그 밖의 형식(svg 등)은 올린 그대로 내보냅니다. */
export const OPTIMIZABLE_IMAGE = /\.(jpe?g|png|webp|avif|gif|tiff?)$/i;
/** 브라우저가 대부분 보여 주는 형식 */
export const WEB_IMAGE = /\.(jpe?g|png|webp|avif|gif|svg)$/i;

/** "/images/team/kim.jpg" → "src/assets/images/team/kim.jpg". 다른 주소(외부 주소 등)면 undefined */
export function imageFile(/** @type {unknown} */ url) {
  if (typeof url !== 'string' || !url.startsWith(IMAGE_URL_PREFIX)) return undefined;
  let rest = url.slice(IMAGE_URL_PREFIX.length);
  try {
    rest = decodeURI(rest);
  } catch {
    // 잘못된 % 표기는 그대로 둡니다.
  }
  return IMAGE_DIR + rest;
}

/**
 * 만들 이미지 너비 목록. 원본보다 크게 늘리지는 않습니다.
 * 예) 원하는 너비 [480, 800, 1200], 원본 665 → [480, 665]
 * @param {number[]} wanted
 * @param {number} original
 */
export function usableWidths(wanted, original) {
  const max = Math.min(original, Math.max(...wanted));
  return [...new Set([...wanted.filter((w) => w < max), max])].sort((a, b) => a - b);
}
