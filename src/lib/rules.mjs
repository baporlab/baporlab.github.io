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

// ───────── 표시 순서 ─────────

/** 구성원·연구 이미지의 "표시 순서"를 비워 두었을 때의 값. 관리 화면의 기본값과 같습니다. */
export const DEFAULT_ORDER = 500;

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
