// Join us 페이지에서 브라우저가 실행합니다(src/pages/vacancies.astro).
// 사이트는 내용을 저장할 때만 새로 만들어지므로, 그 뒤에 마감일이 지난 공고는
// 방문자가 페이지를 연 날(한국 시간)을 기준으로 여기서 "마감된 공고"로 내립니다.
import { isClosed, todayInKorea } from './rules.mjs';

/**
 * 모집 공고 묶음 하나에서 마감일이 지난 공고를 "마감된 공고"로 옮기고, 개수와 안내 문구를 맞춥니다.
 * @param {ParentNode} root data-openings가 붙은 요소
 * @param {string} [today] YYYY-MM-DD (기본: 한국 시간의 오늘)
 */
export function closeExpired(root, today = todayInKorea()) {
  const openList = root.querySelector('[data-open-list]');
  const closedList = root.querySelector('[data-closed-list]');
  const closedBox = /** @type {HTMLElement | null} */ (root.querySelector('[data-closed]'));
  const count = root.querySelector('[data-closed-count]');
  const empty = /** @type {HTMLElement | null} */ (root.querySelector('[data-open-empty]'));
  if (!openList || !closedList || !closedBox || !count || !empty) return;

  // 모집 중 목록은 마감이 가까운 순서입니다. 차례로 맨 위에 넣으면 최근에 마감한 공고가 위로 갑니다.
  for (const item of /** @type {HTMLElement[]} */ ([...openList.children])) {
    if (isClosed(item.dataset.deadline, today)) closedList.prepend(item);
  }
  const closed = closedList.children.length;
  count.textContent = String(closed);
  closedBox.hidden = closed === 0;
  empty.hidden = openList.children.length > 0;
}
