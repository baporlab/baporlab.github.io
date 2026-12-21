// 관리 화면의 논문 입력을 돕습니다. 담당자가 배포를 기다리지 않고 바로 내용을 확인할 수 있게 하려는 것입니다.
//
// 1. 입력 중 미리 찾기: DOI 칸 아래에 "찾는 중..." → "찾았습니다: 제목" / "찾지 못했습니다"를 보여 줍니다.
//    찾으면 그 자리에서 빈 칸(제목, 저자, 저널, 게재일)을 채웁니다. 저장 전이라 미리 보기에도 바로 보입니다.
//    주소째(https://doi.org/...) 붙여 넣으면 칸에서 바로 DOI만 남깁니다(같은 DOI 저장 막기 unique가 알아보도록).
// 2. 저장할 때 채우기: CMS의 저장 직전 이벤트(preSave)에서 빈 칸(제목, 저자, 저널, 게재일)만 Crossref로 채웁니다.
// 3. 저장한 뒤 알림: 목록은 게재일 순서라 오래된 논문은 목록 아래쪽에 들어갑니다. 어디에 있는지 알려 줍니다(postSave).
//
// - 이미 적힌 값은 덮어쓰지 않습니다(배포 때 자동 입력 scripts/fill-doi.mjs와 같은 규칙, crossref.js를 함께 씀).
// - 정보를 가져오지 못해도 저장은 막지 않습니다. 화면에 짧게 알리고, 배포 때 fill-doi가 한 번 더 시도합니다.
// - 1은 CMS의 입력 칸(section[data-key-path="…"] 안의 input)을 찾아, 사람이 입력한 것처럼 값과 input 이벤트를 보냅니다.
//   CMS는 다른 칸을 채우는 공개 방법이 없습니다(커스텀 위젯은 자기 칸만 바꿀 수 있고, 내부 저장소는 밖에 열려 있지 않음).
//   CMS를 올려 칸 모양이 바뀌면 표시·미리 채우기만 안 되고, 저장과 저장 때 채우기(2)는 그대로 됩니다.
//   커스텀 위젯(registerFieldType)을 쓰지 않는 이유: 기본 칸에만 있는 같은 DOI 막기(unique)가 빠지고,
//   등록이 깨지면 관리 화면 전체가 열리지 않습니다. CMS를 올릴 때는 README "3-6. 유지보수 방법"의 확인을 따릅니다.
import { AUTOFILL_FIELDS, DOI_PATTERN, isEmpty, metaFromCrossref, normalizeDoi } from './crossref.js';

const API = 'https://api.crossref.org/works/';
const COLLECTION = 'publications';
/** 저장이 너무 오래 늦어지지 않게, Crossref를 이만큼만 기다립니다. */
export const TIMEOUT_MS = 8000;
/** 입력을 멈추고 이만큼 지나면 미리 찾기를 합니다. */
const TYPING_PAUSE_MS = 600;

export const NOTICE = Object.freeze({
  failed: '논문 정보를 지금 가져오지 못했습니다. 저장은 되었고, 홈페이지에 반영할 때 한 번 더 시도합니다.',
  notFound: 'Crossref에서 찾지 못한 DOI입니다. 저장은 되었습니다. DOI가 맞는지 확인하거나 제목·저자·저널·게재일을 직접 입력해 주세요.',
  noTitle: 'Crossref에 제목이 없는 논문입니다. 저장은 되었습니다. 제목을 직접 입력해 주세요.',
});

/**
 * @typedef {{ status: 'found', meta: ReturnType<typeof metaFromCrossref> } | { status: 'notFound' | 'failed' }} Lookup
 * @typedef {{ fetch?: typeof fetch, timeoutMs?: number, cache?: Map<string, Promise<Lookup>> }} LookupOptions
 */

/** 한 번 찾은 DOI는 다시 묻지 않습니다(미리 찾기와 저장 때 채우기가 함께 씀). 통신 실패는 기억하지 않습니다. */
const CACHE = new Map();

/**
 * DOI 하나를 Crossref에서 찾습니다. 실패해도 예외를 던지지 않고 status로 알려 줍니다.
 * @param {string} doi 정리한 DOI
 * @param {LookupOptions} [options]
 * @returns {Promise<Lookup>}
 */
export function lookup(doi, { fetch: get = globalThis.fetch, timeoutMs = TIMEOUT_MS, cache = CACHE } = {}) {
  const key = doi.toLowerCase();
  let found = cache.get(key);
  if (!found) {
    found = (async () => {
      try {
        const res = await get(API + encodeURIComponent(doi), { signal: AbortSignal.timeout(timeoutMs) });
        if (res.status === 404) return /** @type {Lookup} */ ({ status: 'notFound' });
        if (!res.ok) throw new Error(`Crossref ${res.status}`);
        return /** @type {Lookup} */ ({ status: 'found', meta: metaFromCrossref((await res.json()).message) });
      } catch {
        cache.delete(key);
        return /** @type {Lookup} */ ({ status: 'failed' });
      }
    })();
    cache.set(key, found);
  }
  return found;
}

/**
 * 저장할 논문 내용에서 DOI를 정리하고 빈 칸을 Crossref로 채웁니다. 받은 객체는 바꾸지 않습니다.
 * @param {Record<string, unknown>} data
 * @param {LookupOptions} [options]
 * @returns {Promise<{ changes: Record<string, unknown>, notice?: string }>} 바뀐 칸만 담은 changes
 */
export async function autofill(data, options) {
  /** @type {Record<string, unknown>} */
  const changes = {};
  const doi = normalizeDoi(data.doi);
  if (doi !== data.doi) changes.doi = doi;
  const needs = AUTOFILL_FIELDS.filter((k) => isEmpty(data[k]));
  if (!doi || !needs.length) return { changes };
  const r = await lookup(doi, options);
  if (r.status === 'notFound') return { changes, notice: NOTICE.notFound };
  if (r.status === 'failed') return { changes, notice: NOTICE.failed };
  /** @type {Record<string, unknown>} */
  const meta = r.meta;
  for (const k of needs) if (!isEmpty(meta[k])) changes[k] = meta[k];
  return { changes, notice: needs.includes('title') && !changes.title ? NOTICE.noTitle : undefined };
}

/** 미리 찾기 결과를 DOI 칸 아래에 보일 글로 바꿉니다. */
export function statusText(/** @type {Lookup} */ r) {
  if (r.status === 'notFound') return '찾지 못했습니다. DOI가 맞는지 확인해 주세요. (맞으면 저장한 뒤 제목·저자·저널·게재일을 직접 입력)';
  if (r.status === 'failed') return '지금은 확인하지 못했습니다. 그대로 저장하면 저장할 때 다시 찾습니다.';
  const { title, journal, date } = r.meta;
  if (!title) return '찾았지만 Crossref에 제목이 없습니다. 저장한 뒤 제목을 직접 입력해 주세요.';
  const short = title.length > 70 ? `${title.slice(0, 70)}…` : title;
  const extra = [date?.slice(0, 4), journal].filter(Boolean).join(', ');
  return `찾았습니다: ${short}${extra ? ` (${extra})` : ''}`;
}

/** 저장한 뒤 알림. 목록은 게재일 순서라 새 논문이 맨 위에 오지 않을 수 있어 자리를 알려 줍니다. */
export function savedText(/** @type {Record<string, any>} */ data) {
  const title = String(data.title ?? '');
  const name = title ? `"${title.length > 50 ? `${title.slice(0, 50)}…` : title}"` : `DOI ${data.doi}`;
  const date = String(data.date ?? '').slice(0, 10);
  return date
    ? `저장했습니다: ${name}. 논문 목록은 게재일 순서라 이 논문은 ${date} 자리에 있습니다.`
    : `저장했습니다: ${name}. 게재일이 아직 없어 목록의 아래쪽에 있을 수 있습니다.`;
}

const NOTICE_ID = 'doi-autofill-notice';

/** 화면 위쪽에 잠깐 안내를 띄웁니다(누르면 닫힘). 앞의 안내가 남아 있으면 새 안내로 바꿉니다. */
function showNotice(/** @type {string} */ text) {
  document.getElementById(NOTICE_ID)?.remove();
  const box = document.createElement('div');
  box.id = NOTICE_ID;
  box.setAttribute('role', 'status');
  box.textContent = text;
  box.title = '누르면 닫힙니다';
  Object.assign(box.style, {
    position: 'fixed', top: '12px', left: '50%', transform: 'translateX(-50%)', zIndex: '99999',
    maxWidth: 'min(640px, 90vw)', padding: '12px 16px', borderRadius: '8px', cursor: 'pointer',
    background: '#fff7e0', color: '#3d2e00', border: '1px solid #e0b84d', boxShadow: '0 4px 16px rgba(0,0,0,.15)',
    font: '14px/1.5 system-ui, sans-serif',
  });
  box.addEventListener('click', () => box.remove());
  document.body.append(box);
  setTimeout(() => box.remove(), 12000);
}

/** 저장 직전에 띄운 알림(실패 이유)을 저장한 뒤 알림에 이어 붙이려고 잠깐 기억합니다. */
let pendingNotice = '';

/**
 * CMS가 저장 직전에 부르는 함수. entry와 data는 CMS가 넘기는 Immutable.js Map입니다.
 * 바꾼 data를 돌려주면 그 내용이 저장되고, 아무것도 돌려주지 않으면 그대로 저장됩니다.
 * @param {{ entry: { get(key: string): any } }} event
 */
export async function onPreSave({ entry }) {
  if (entry.get('collection') !== COLLECTION) return undefined;
  let data = entry.get('data');
  const { changes, notice } = await autofill(data.toJS());
  pendingNotice = notice ?? '';
  if (notice) showNotice(notice);
  if (!Object.keys(changes).length) return undefined;
  for (const [k, v] of Object.entries(changes)) data = data.set(k, v);
  return data;
}

/** CMS가 저장한 뒤 부르는 함수. 저장한 논문이 목록 어디에 있는지 알립니다. */
export function onPostSave(/** @type {{ entry: { get(key: string): any } }} */ { entry }) {
  if (entry.get('collection') !== COLLECTION) return;
  showNotice([savedText(entry.get('data').toJS()), pendingNotice].filter(Boolean).join(' '));
  pendingNotice = '';
}

// ───────── DOI 칸 미리 찾기 (화면에 덧붙임) ─────────

const STATUS_ID = 'doi-lookup-status';

/** 칸의 값을 바꾸고 CMS에 알립니다(사람이 입력한 것처럼 input·change 이벤트를 보냄). news-summary.js도 씁니다. */
export function setInputValue(/** @type {HTMLInputElement} */ input, /** @type {string} */ value) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/** CMS가 화면을 다시 그릴 때까지 잠깐 기다립니다. */
export const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

/** 편집 칸(입력란이나 버튼이 있는 쪽. 미리 보기 쪽에도 같은 표시가 있지만 글자만 있음) */
export const editorSection = (/** @type {string} */ key) =>
  [...document.querySelectorAll(`section[data-key-path="${key}"]`)].find((s) => s.querySelector('input, button'));

/** @returns {HTMLInputElement | null} */
const fieldInput = (/** @type {string} */ key) => editorSection(key)?.querySelector('input[type="text"], input[type="date"]') ?? null;

/** 저자 목록의 입력란들(순서대로) */
const authorInputs = () =>
  [...document.querySelectorAll('section[data-key-path^="authors."]')]
    .filter((s) => /^authors\.\d+$/.test(s.dataset.keyPath ?? '') && s.querySelector('input'))
    .sort((a, b) => Number(a.dataset.keyPath?.split('.')[1]) - Number(b.dataset.keyPath?.split('.')[1]))
    .map((s) => /** @type {HTMLInputElement} */ (s.querySelector('input[type="text"]')))
    .filter(Boolean);

/** 저자 목록의 "추가" 버튼. 화면 언어와 관계없이 찾으려고 글자 대신 아이콘(add)과 위치로 찾습니다. */
const addAuthorButton = () =>
  [...(editorSection('authors')?.querySelectorAll('button') ?? [])].find(
    (b) => !b.closest('[draggable]') && [...b.querySelectorAll('span')].some((x) => x.textContent?.trim() === 'add'),
  );

/** 저자 항목 하나의 "제거" 버튼: 순서·옵션·접기 버튼이 아닌 것 */
const removeAuthorButton = (/** @type {HTMLInputElement} */ input) =>
  [...(input.closest('[draggable]')?.querySelectorAll('button') ?? [])].find(
    (b) => !b.dataset.action && !b.hasAttribute('aria-expanded') && !b.hasAttribute('aria-haspopup') && !b.closest('section[data-key-path^="authors."]'),
  );

/** 저자 항목 수(접혀 있어도 셈) */
const authorItemCount = () => editorSection('authors')?.querySelectorAll('[draggable]').length ?? 0;

/**
 * 저자 목록의 "모두 펼치기"·"모두 접기" 버튼. 화면 언어와 관계없이 찾으려고 글자 대신 모양으로 찾습니다:
 * 항목 목록(…-item-list. 지운 항목의 "복원" 버튼도 여기 있음) 밖에 있고, 설명(aria-label)과 아이콘이 없는 글자 버튼 두 개
 * (앞이 펼치기, 뒤가 접기). 두 개가 아니면 찾지 못한 것으로 봅니다.
 */
function authorToggleButtons() {
  const buttons = [...(editorSection('authors')?.querySelectorAll('button') ?? [])].filter(
    (b) =>
      !b.closest('[id$="-item-list"]') &&
      !b.closest('[draggable]') &&
      !b.hasAttribute('aria-label') &&
      ![...b.querySelectorAll('span')].some((x) => x.className.includes('icon')),
  );
  return buttons.length === 2 ? { expand: buttons[0], collapse: buttons[1] } : null;
}

/**
 * 저자 항목을 모두 펼칩니다. 접힌 항목은 입력란이 없어 값을 읽거나 넣을 수 없기 때문입니다.
 * @returns {Promise<{ visible: boolean, clicked: boolean }>} 다 보이는지, 이 함수가 펼쳤는지
 */
async function expandAuthors() {
  const toggles = authorToggleButtons();
  const clicked = !!toggles && !toggles.expand.disabled;
  if (clicked) toggles.expand.click();
  return { visible: await waitFor(() => authorInputs().length === authorItemCount()), clicked };
}

/** 저자 항목을 모두 접습니다(저자가 많아도 화면이 길어지지 않게). */
function collapseAuthors() {
  const toggles = authorToggleButtons();
  if (toggles && !toggles.collapse.disabled) toggles.collapse.click();
}

/** 조건이 맞을 때까지 화면이 바뀌기를 몇 번 기다립니다. */
async function waitFor(/** @type {() => boolean} */ ok, frames = 20) {
  for (let i = 0; i < frames && !ok(); i++) await nextFrame();
  return ok();
}

/**
 * 이 기능이 넣은 저자 항목과 빈 항목을 뒤에서부터 지웁니다. 채우다 막혔을 때 부릅니다.
 * 빈 항목이 남으면 필수 칸이라 저장이 막히고, 일부만 남으면 저장 때 채우기(preSave)가 빈 칸으로 보지 않아 모자란 채 저장되기 때문입니다.
 * 그사이 담당자가 쓴 값(ours에 없는 값)을 만나면 거기서 멈춥니다(사람이 쓴 값은 지우지 않음).
 */
async function clearAuthors(/** @type {Set<string>} */ ours) {
  for (let guard = 0; guard < 200; guard++) {
    const last = authorInputs().at(-1);
    if (!last) return true;
    if (last.value !== '' && !ours.has(last.value)) return false;
    const before = authorInputs().length;
    const button = removeAuthorButton(last);
    if (!button) return false;
    button.click();
    if (!(await waitFor(() => authorInputs().length < before))) return false;
  }
  return false;
}

/**
 * 저자 목록을 list로 맞춥니다. 항목을 하나씩 더하면서 바로 값을 넣고, 남는 항목은 지웁니다.
 * 중간에 막히거나 그사이 DOI가 바뀌면 저자 칸을 비워 false를 돌려줍니다(그러면 다음 미리 채우기나 저장 때 preSave가 채움).
 */
async function setAuthors(
  /** @type {string[]} */ list,
  /** @type {() => boolean} */ stale,
  /** @type {string[] | undefined} */ previous,
) {
  /** 이 기능이 넣었거나 넣을 값: 앞서 미리 채운 값과 이번 값 */
  const ours = new Set([...(previous ?? []), ...list]);
  try {
    for (let i = 0; i < list.length; i++) {
      if (stale()) throw new Error('그사이 DOI가 바뀜');
      if (authorInputs().length <= i) {
        const button = addAuthorButton();
        if (!button) throw new Error('저자 추가 버튼 없음');
        button.click();
        if (!(await waitFor(() => authorInputs().length > i))) throw new Error('저자 항목이 늘지 않음');
      }
      const input = authorInputs()[i];
      if (input.value !== list[i]) setInputValue(input, list[i]);
    }
    while (authorInputs().length > list.length) {
      if (stale()) throw new Error('그사이 DOI가 바뀜');
      const before = authorInputs().length;
      const button = removeAuthorButton(/** @type {HTMLInputElement} */ (authorInputs().at(-1)));
      if (!button) throw new Error('저자 제거 버튼 없음');
      button.click();
      if (!(await waitFor(() => authorInputs().length < before))) throw new Error('저자 항목이 줄지 않음');
    }
    await nextFrame();
    if (sameList(authorInputs().map((x) => x.value), list)) return true;
    throw new Error('저자 값이 맞지 않음');
  } catch (e) {
    console.warn('[doi-autofill] 저자 칸을 채우지 못했습니다', e);
    await clearAuthors(ours);
    return false;
  }
}

const sameList = (/** @type {string[]} */ a, /** @type {string[] | undefined} */ b) => !!b && a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * 미리 찾은 정보로 채울 칸을 고릅니다. 빈 칸, 또는 앞서 이 기능이 넣고 아무도 고치지 않은 칸만 고릅니다(직접 쓴 값은 그대로).
 * @param {{ title: string, authors: string[], journal: string, date?: string }} meta Crossref에서 찾은 값
 * @param {{ title?: string, authors?: string[], journal?: string, date?: string }} current 지금 화면의 값
 * @param {{ title?: string, authors?: string[], journal?: string, date?: string }} filled 앞서 이 기능이 넣은 값
 * @returns {{ title?: string, authors?: string[], journal?: string, date?: string }} 채울 칸과 값
 */
export function planFill(meta, current, filled) {
  /** @type {Record<string, any>} */
  const plan = {};
  for (const k of /** @type {const} */ (['title', 'journal', 'date'])) {
    const want = meta[k];
    const now = current[k] ?? '';
    if (want && now !== want && (now === '' || now === filled[k])) plan[k] = want;
  }
  const now = current.authors ?? [];
  const replaceable = now.every((v) => v === '') || sameList(now, filled.authors);
  if (meta.authors.length && replaceable && !sameList(now, meta.authors)) plan.authors = meta.authors;
  return plan;
}

/**
 * 편집 화면의 빈 칸을 채웁니다. 칸을 찾지 못하거나 값이 들어가지 않으면 그 칸은 건너뜁니다(저장 때 preSave가 채움).
 * @param {ReturnType<typeof metaFromCrossref>} meta
 * @param {Record<string, any>} filled 앞서 넣은 값(이 함수가 고침)
 * @param {() => boolean} stale 그사이 DOI를 다시 입력했으면 true. 그러면 남은 칸은 채우지 않고 멈춥니다.
 * @returns {Promise<{ done: string[], missed: string[] }>}
 */
async function fillForm(meta, filled, stale) {
  // 저자 추가 버튼을 누르면 CMS가 새 항목으로 화면을 내립니다. 담당자가 보던 자리와 입력 중이던 칸을 끝나고 되돌립니다.
  const active = document.activeElement;
  const scrollers = scrollParents(fieldInput('doi') ?? document.body).map((el) => /** @type {const} */ ([el, el.scrollTop]));
  const restore = () => {
    // 담당자가 그사이 다른 칸을 눌렀으면 그대로 둡니다. CMS가 저자 항목으로 옮긴 경우만 되돌립니다.
    const now = document.activeElement;
    const movedByCms = !now || now === document.body || !!now.closest('section[data-key-path^="authors"]');
    if (!movedByCms || now === active) return;
    if (active instanceof HTMLElement && active.isConnected) active.focus({ preventScroll: true });
    for (const [el, top] of scrollers) el.scrollTop = top;
  };
  try {
    return await fillFields(meta, filled, stale);
  } finally {
    // CMS가 새 항목으로 옮기는 동작(부드러운 스크롤)이 조금 늦게 끝나므로 두 번 되돌립니다.
    restore();
    await new Promise((resolve) => setTimeout(resolve, 300));
    restore();
  }
}

/** 화면을 내릴 수 있는 바깥 상자들 */
function scrollParents(/** @type {HTMLElement} */ el) {
  const out = [];
  for (let n = el.parentElement; n; n = n.parentElement) if (n.scrollHeight > n.clientHeight) out.push(n);
  return out;
}

/** fillForm의 본체: 칸마다 값을 넣고 들어갔는지 확인합니다. */
async function fillFields(
  /** @type {ReturnType<typeof metaFromCrossref>} */ meta,
  /** @type {Record<string, any>} */ filled,
  /** @type {() => boolean} */ stale,
) {
  const done = [];
  const missed = [];
  const inputs = { title: fieldInput('title'), journal: fieldInput('journal'), date: fieldInput('date') };
  // 접힌 저자는 입력란이 없어 비었다고 잘못 볼 수 있으므로 먼저 펼칩니다. 다 펼치지 못하면 저자 칸은 건드리지 않습니다.
  const expanded = await expandAuthors();
  const current = { title: inputs.title?.value, journal: inputs.journal?.value, date: inputs.date?.value, authors: authorInputs().map((x) => x.value) };
  const plan = planFill(meta, current, filled);
  if (!expanded.visible && plan.authors) {
    delete plan.authors;
    missed.push('authors');
  }
  for (const k of /** @type {const} */ (['title', 'journal', 'date'])) {
    const want = plan[k];
    const input = inputs[k];
    if (!want || stale()) continue;
    if (!input) { missed.push(k); continue; }
    setInputValue(input, want);
    await nextFrame();
    if (input.value === want) { filled[k] = want; done.push(k); } else missed.push(k);
  }
  if (plan.authors && !stale()) {
    if (await setAuthors(plan.authors, stale, filled.authors)) {
      filled.authors = plan.authors;
      done.push('authors');
    } else {
      delete filled.authors;
      missed.push('authors');
    }
  }
  // 저자를 채웠거나 확인하려고 펼쳤으면 다시 접어 둡니다(펼쳐 보려면 "모두 펼치기"). 담당자가 펼쳐 둔 목록은 그대로.
  if (authorItemCount() && (done.includes('authors') || expanded.clicked)) collapseAuthors();
  return { done, missed };
}

/** 논문 편집 화면의 DOI 칸을 찾아, 처음 보는 칸이면 미리 찾기를 붙입니다. */
function enhanceDoiField() {
  if (!location.hash.startsWith(`#/collections/${COLLECTION}/`)) return;
  const section = editorSection('doi');
  const input = section?.querySelector('input[type="text"]');
  if (!section || !(input instanceof HTMLInputElement) || input.dataset.doiLookup) return;
  input.dataset.doiLookup = 'on';

  document.getElementById(STATUS_ID)?.remove();
  const status = document.createElement('p');
  status.id = STATUS_ID;
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  Object.assign(status.style, { margin: '4px 0 0', font: '13px/1.5 system-ui, sans-serif', minHeight: '1.5em' });
  section.append(status);
  const show = (/** @type {string} */ text, /** @type {string} */ color = 'inherit') => {
    status.textContent = text;
    status.style.color = color;
  };

  let timer = 0;
  let turn = 0;
  /** 이 편집 화면에서 미리 채우기로 넣은 값. 그대로 남아 있는 칸은 DOI를 바꾸면 새 값으로 바꿉니다. */
  const filled = {};
  /** 미리 채우기는 한 번에 하나씩 합니다(앞의 것이 멈추고 저자 칸을 비운 뒤에 다음 것). */
  let filling = Promise.resolve();
  const check = async () => {
    const doi = normalizeDoi(input.value);
    const mine = ++turn;
    if (!DOI_PATTERN.test(doi)) return show('');
    show('찾는 중...', '#555');
    const r = await lookup(doi);
    if (mine !== turn) return; // 그사이 다시 입력함
    show(statusText(r), r.status === 'found' && r.meta.title ? '#1a6b2f' : '#8a5a00');
    if (r.status !== 'found') return;
    const stale = () => mine !== turn;
    const run = filling.then(() => (stale() ? null : fillForm(r.meta, filled, stale)));
    filling = run.then(() => undefined, () => undefined);
    try {
      const result = await run;
      if (!result || stale()) return;
      const { done, missed } = result;
      const note = [done.length ? '빈 칸을 채웠습니다.' : '', missed.length ? '일부 칸은 저장할 때 채웁니다.' : ''].filter(Boolean).join(' ');
      if (note) show(`${statusText(r)} ${note}`, '#1a6b2f');
    } catch (e) {
      // 화면 모양이 달라 채우지 못해도 저장 때 preSave가 빈 칸을 채웁니다.
      console.warn('[doi-autofill] 미리 채우기를 하지 못했습니다', e);
    }
  };
  // 주소째 넣었으면 DOI만 남깁니다. 저장된 DOI와 글자가 같아져 같은 DOI 막기(unique)가 알아봅니다.
  const tidy = () => {
    const doi = normalizeDoi(input.value);
    if (doi !== input.value) setInputValue(input, doi);
  };
  input.addEventListener('input', () => {
    turn++; // 진행 중인 미리 찾기·채우기는 이 순간부터 낡은 것
    clearTimeout(timer);
    timer = window.setTimeout(check, TYPING_PAUSE_MS);
  });
  input.addEventListener('paste', () => setTimeout(tidy, 0));
  input.addEventListener('blur', tidy);
}

// 관리 화면에서만 등록합니다(테스트에서 불러올 때는 등록하지 않음).
const cms = /** @type {any} */ (globalThis).CMS;
if (cms?.registerEventListener) {
  cms.registerEventListener({ name: 'preSave', handler: onPreSave });
  cms.registerEventListener({ name: 'postSave', handler: onPostSave });
  // 편집 화면은 주소(#/...)만 바뀌며 다시 그려지므로, 화면이 바뀔 때마다 DOI 칸을 찾습니다(한 번에 한 번만).
  let queued = false;
  if (typeof MutationObserver === 'function' && globalThis.document?.body) new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      enhanceDoiField();
    });
  }).observe(document.body, { childList: true, subtree: true });
}
