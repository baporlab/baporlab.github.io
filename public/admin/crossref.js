// Crossref 응답을 논문 칸(제목, 저자, 저널, 게재일)으로 바꾸는 규칙.
// 관리 화면(브라우저, doi-autofill.js)과 배포 때 자동 입력(Node, scripts/fill-doi.mjs)이 함께 씁니다.
// 그래서 브라우저와 Node 양쪽에서 도는 순수 함수만 둡니다(import 없음).
//
// normalizeDoi, DOI_PATTERN, AUTOFILL_FIELDS는 src/lib/rules.mjs에도 있습니다. 사이트 빌드는 public/ 안의 파일을
// 불러올 수 없어서 두 곳에 두고, 값이 같은지는 tests/crossref.test.mjs가 확인합니다.

/** Crossref로 채우는 칸 */
export const AUTOFILL_FIELDS = Object.freeze(['title', 'authors', 'journal', 'date']);

/** https://doi.org/ 주소나 doi: 앞머리를 떼고 앞뒤 공백을 지웁니다. */
export const normalizeDoi = (/** @type {unknown} */ doi) =>
  String(doi ?? '')
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .trim();

/** 정리한 DOI가 맞는 모양인지 (10.으로 시작). 관리 화면의 미리 찾기가 씁니다. */
export const DOI_PATTERN = /^10\.\d{4,9}\/\S+$/;

/** 없는 값, 빈 글자, 빈 목록만 비었다고 봅니다. */
export const isEmpty = (/** @type {unknown} */ v) => v == null || v === '' || (Array.isArray(v) && v.length === 0);

/** @type {Record<string, string>} */
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decodeEntities = (/** @type {string} */ s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
    e[0] === '#'
      ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
      : (ENTITIES[e.toLowerCase()] ?? m),
  );

/**
 * 태그를 지우고 HTML 문자 표기를 풀고 공백을 하나로 줄입니다.
 * Crossref가 주는 하이픈(U+2010, U+2011)은 기존 논문과 표기가 섞이지 않게 보통 하이픈(-)으로 바꿉니다.
 */
export const clean = (/** @type {unknown} */ s) =>
  decodeEntities(String(s ?? '').replace(/<[^>]+>/g, ''))
    .replace(/[\u2010\u2011]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * 가장 이른 날짜를 쓰되, 연도만 있는 날짜보다 월·일까지 있는 날짜를 우선합니다.
 * @param {Record<string, any>} m Crossref의 message
 * @returns {string | undefined} YYYY-MM-DD
 */
export const pickDate = (m) => {
  /** @type {number[][]} */
  const all = ['published-online', 'published-print', 'published', 'issued']
    .map((k) => m[k]?.['date-parts']?.[0])
    .filter((p) => p?.[0]);
  const best = Math.max(0, ...all.map((p) => p.length));
  const [y, mo = 1, d = 1] =
    all.filter((p) => p.length === best).sort((a, b) => a[0] - b[0] || (a[1] ?? 1) - (b[1] ?? 1) || (a[2] ?? 1) - (b[2] ?? 1))[0] ?? [];
  return y ? `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` : undefined;
};

/**
 * Crossref의 message를 논문 칸으로 바꿉니다. 값이 없는 칸은 빈 글자·빈 목록·undefined입니다.
 * @param {Record<string, any>} m
 * @returns {{ title: string, authors: string[], journal: string, date: string | undefined }}
 */
export const metaFromCrossref = (m) => ({
  title: clean(m.title?.[0]),
  authors: (m.author ?? [])
    .map((/** @type {Record<string, string>} */ a) => clean([a.given, a.family].filter(Boolean).join(' ') || a.name))
    .filter(Boolean),
  journal: clean(m['container-title']?.[0] || m.publisher),
  date: pickDate(m),
});
