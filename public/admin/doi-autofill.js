// 관리 화면의 논문 입력을 돕습니다. 담당자가 배포를 기다리지 않고 바로 내용을 확인할 수 있게 하려는 것입니다.
//
// 1. 입력 중 미리 찾기: DOI 칸 아래에 "찾는 중..." → "찾았습니다: 제목" / "찾지 못했습니다"를 보여 줍니다.
//    주소째(https://doi.org/...) 붙여 넣으면 칸에서 바로 DOI만 남깁니다(같은 DOI 저장 막기 unique가 알아보도록).
// 2. 저장할 때 채우기: CMS의 저장 직전 이벤트(preSave)에서 빈 칸(제목, 저자, 저널, 게재일)만 Crossref로 채웁니다.
// 3. 저장한 뒤 알림: 목록은 게재일 순서라 오래된 논문은 목록 아래쪽에 들어갑니다. 어디에 있는지 알려 줍니다(postSave).
//
// - 이미 적힌 값은 덮어쓰지 않습니다(배포 때 자동 입력 scripts/fill-doi.mjs와 같은 규칙, crossref.js를 함께 씀).
// - 정보를 가져오지 못해도 저장은 막지 않습니다. 화면에 짧게 알리고, 배포 때 fill-doi가 한 번 더 시도합니다.
// - 1은 CMS의 입력 칸 모양(section[data-key-path="doi"])을 찾아 덧붙입니다. CMS를 올려 모양이 바뀌면 표시만 안 나오고
//   저장과 채우기는 그대로 됩니다. 커스텀 위젯(registerFieldType)을 쓰지 않는 이유: 기본 칸에만 있는 같은 DOI 막기(unique)가
//   빠지고, 등록이 깨지면 관리 화면 전체가 열리지 않습니다. CMS를 올릴 때는 README "관리 화면(CMS) 버전 올리기"의 확인을 따릅니다.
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

/** 칸의 값을 바꾸고 CMS에 알립니다(사람이 입력한 것처럼 input 이벤트를 보냄). */
function setInputValue(/** @type {HTMLInputElement} */ input, /** @type {string} */ value) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/** 논문 편집 화면의 DOI 칸을 찾아, 처음 보는 칸이면 미리 찾기를 붙입니다. */
function enhanceDoiField() {
  if (!location.hash.startsWith(`#/collections/${COLLECTION}/`)) return;
  const section = document.querySelector('section[data-key-path="doi"]');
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
  const check = async () => {
    const doi = normalizeDoi(input.value);
    const mine = ++turn;
    if (!DOI_PATTERN.test(doi)) return show('');
    show('찾는 중...', '#555');
    const r = await lookup(doi);
    if (mine !== turn) return; // 그사이 다시 입력함
    show(statusText(r), r.status === 'found' && r.meta.title ? '#1a6b2f' : '#8a5a00');
  };
  // 주소째 넣었으면 DOI만 남깁니다. 저장된 DOI와 글자가 같아져 같은 DOI 막기(unique)가 알아봅니다.
  const tidy = () => {
    const doi = normalizeDoi(input.value);
    if (doi !== input.value) setInputValue(input, doi);
  };
  input.addEventListener('input', () => {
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
