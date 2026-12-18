// 관리 화면에서 논문을 저장하는 순간 DOI로 Crossref를 찾아 빈 칸(제목, 저자, 저널, 게재일)을 채웁니다.
// 담당자가 배포를 기다리지 않고 바로 내용을 확인할 수 있게 하려는 것입니다.
//
// - 이미 적힌 값은 덮어쓰지 않습니다(배포 때 자동 입력 scripts/fill-doi.mjs와 같은 규칙, crossref.js를 함께 씀).
// - 정보를 가져오지 못해도 저장은 막지 않습니다. 화면에 짧게 알리고, 배포 때 fill-doi가 한 번 더 시도합니다.
// - CMS의 저장 직전 이벤트(preSave)를 씁니다. CMS 버전을 올릴 때는 README "관리 화면(CMS) 버전 올리기"의 확인을 따릅니다.
import { AUTOFILL_FIELDS, isEmpty, metaFromCrossref, normalizeDoi } from './crossref.js';

const API = 'https://api.crossref.org/works/';
const COLLECTION = 'publications';
/** 저장이 너무 오래 늦어지지 않게, Crossref를 이만큼만 기다립니다. */
export const TIMEOUT_MS = 8000;

export const NOTICE = Object.freeze({
  failed: '논문 정보를 지금 가져오지 못했습니다. 저장은 되었고, 홈페이지에 반영할 때 한 번 더 시도합니다.',
  notFound: 'Crossref에서 찾지 못한 DOI입니다. 저장은 되었습니다. DOI가 맞는지 확인하거나 제목·저자·저널·게재일을 직접 입력해 주세요.',
  noTitle: 'Crossref에 제목이 없는 논문입니다. 저장은 되었습니다. 제목을 직접 입력해 주세요.',
});

/**
 * 저장할 논문 내용에서 DOI를 정리하고 빈 칸을 Crossref로 채웁니다. 받은 객체는 바꾸지 않습니다.
 * @param {Record<string, unknown>} data
 * @param {{ fetch?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<{ changes: Record<string, unknown>, notice?: string }>} 바뀐 칸만 담은 changes
 */
export async function autofill(data, { fetch: get = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  /** @type {Record<string, unknown>} */
  const changes = {};
  const doi = normalizeDoi(data.doi);
  if (doi !== data.doi) changes.doi = doi;
  const needs = AUTOFILL_FIELDS.filter((k) => isEmpty(data[k]));
  if (!doi || !needs.length) return { changes };
  try {
    const res = await get(API + encodeURIComponent(doi), { signal: AbortSignal.timeout(timeoutMs) });
    if (res.status === 404) return { changes, notice: NOTICE.notFound };
    if (!res.ok) throw new Error(`Crossref ${res.status}`);
    /** @type {Record<string, unknown>} */
    const meta = metaFromCrossref((await res.json()).message);
    for (const k of needs) if (!isEmpty(meta[k])) changes[k] = meta[k];
    return { changes, notice: needs.includes('title') && !changes.title ? NOTICE.noTitle : undefined };
  } catch {
    return { changes, notice: NOTICE.failed };
  }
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

/**
 * CMS가 저장 직전에 부르는 함수. entry와 data는 CMS가 넘기는 Immutable.js Map입니다.
 * 바꾼 data를 돌려주면 그 내용이 저장되고, 아무것도 돌려주지 않으면 그대로 저장됩니다.
 * @param {{ entry: { get(key: string): any } }} event
 */
export async function onPreSave({ entry }) {
  if (entry.get('collection') !== COLLECTION) return undefined;
  let data = entry.get('data');
  const { changes, notice } = await autofill(data.toJS());
  if (notice) showNotice(notice);
  if (!Object.keys(changes).length) return undefined;
  for (const [k, v] of Object.entries(changes)) data = data.set(k, v);
  return data;
}

// 관리 화면에서만 등록합니다(테스트에서 불러올 때는 등록하지 않음).
const cms = /** @type {any} */ (globalThis).CMS;
if (cms?.registerEventListener) cms.registerEventListener({ name: 'preSave', handler: onPreSave });
