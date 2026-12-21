// 모집 공고 본문을 목록 카드와 상세 페이지에 맞게 다듬는 규칙입니다(src/lib/data.ts의 getOpenings가 씀).

/** 목록 카드 요약의 최대 글자 수(카드에서는 3줄까지만 보임) */
export const SUMMARY_MAX = 160;

const norm = (/** @type {string} */ s) => s.replace(/[*_`~]/g, '').replace(/\s+/g, ' ').trim();

/**
 * 본문 맨 앞의 제목 줄(# …)이 공고 제목과 같으면 뺍니다.
 * 상세 페이지는 제목을 따로 크게 보여 주므로, 본문에 같은 제목을 다시 적으면 두 번 나옵니다.
 */
export function stripTitleHeading(/** @type {string} */ body, /** @type {string} */ title) {
  const m = /^\s*#{1,6}[ \t]+(.+?)[ \t#]*(?:\r?\n|$)/.exec(body);
  if (!m || norm(m[1]) !== norm(title)) return body;
  return body.slice(m[0].length).replace(/^\s*\n/, '');
}

/**
 * 굵게(**…**)가 한글에 바로 붙어 있어도 굵게 나오게 합니다.
 * 마크다운 규칙(CommonMark)은 닫는 ** 앞이 문장부호이고 뒤가 글자이면 굵게로 보지 않아서,
 * "**연구실(BAPOR Lab)**에서", "**“질문?”**입니다"가 별표째 나옵니다. 이런 줄의 **…**을 <strong>으로 바꿉니다.
 * 코드(```, `)가 있는 줄은 건드리지 않습니다.
 */
export function fixCjkStrong(/** @type {string} */ md) {
  let fence = false;
  return md
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        fence = !fence;
        return line;
      }
      if (fence || line.includes('`')) return line;
      return line.replace(/\*\*(?=\S)([^*\n]*?\S)\*\*/g, '<strong>$1</strong>');
    })
    .join('\n');
}

/** 마크다운 한 덩이를 평문으로(요약용) */
function plain(/** @type {string} */ md) {
  return md
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 목록 카드에 보일 짧은 요약. 요약 칸(summary)을 적었으면 그것을, 아니면 본문의 첫 문단(제목 줄 제외)을 씁니다.
 * 길면 SUMMARY_MAX 글자에서 자르고 "…"를 붙입니다.
 */
export function openingSummary(/** @type {string | undefined} */ summary, /** @type {string} */ body) {
  let text = plain(summary ?? '');
  if (!text) {
    const blocks = body.replace(/\r\n/g, '\n').split(/\n\s*\n/);
    const first = blocks.find((b) => b.trim() && !/^\s*(#{1,6}\s|---|\*\*\*|```)/.test(b));
    text = plain(first ?? '');
  }
  return text.length > SUMMARY_MAX ? `${text.slice(0, SUMMARY_MAX - 1).trimEnd()}…` : text;
}
