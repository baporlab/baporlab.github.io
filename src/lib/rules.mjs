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
