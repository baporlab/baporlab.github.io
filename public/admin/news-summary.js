// 관리 화면의 뉴스 입력을 돕습니다: "관련 링크" 칸 아래 [링크로 제목·내용 채우기] 버튼.
//
// 1. 담당자가 기사 주소를 "관련 링크"에 넣고 버튼을 누릅니다.
// 2. 요약 서버(workers/news-summary, Cloudflare Worker)가 기사를 가져와 Claude로 제목과 내용을 만듭니다.
//    API 키는 그 서버에만 있습니다. 여기서는 관리 화면에 로그인한 사람의 토큰만 보내고, 서버가 GitHub에 물어 확인합니다.
// 3. 빈 칸(제목, 내용)만 채웁니다. 직접 쓴 글은 덮어쓰지 않고, 만든 글을 버튼 아래에 보여 줍니다.
//    담당자가 읽고 고친 뒤 저장합니다. 자동으로 저장하지 않습니다.
//
// - 칸 찾기·값 넣기는 doi-autofill.js와 같은 방법(입력 칸에 값과 input 이벤트)을 씁니다.
//   내용(body)은 글자 편집기(contenteditable)라 붙여 넣기처럼 글자를 넣습니다.
//   CMS를 올려 화면 모양이 바뀌면 이 버튼만 안 될 수 있고, 저장 등 다른 기능에는 영향이 없습니다.
import { editorSection, nextFrame, setInputValue } from './doi-autofill.js';

/** 요약 서버(Worker) 이름. workers/news-summary/wrangler.jsonc의 name과 같아야 합니다. */
export const SUMMARY_WORKER = 'baporlab-news-summary';

/**
 * 요약 서버 주소를 로그인 서버 주소(config.yml의 base_url)에서 만듭니다. 두 서버는 같은 Cloudflare 계정에 두므로
 * 주소 끝(<계정>.workers.dev)이 같습니다. 그래서 로그인 서버를 옮겨 base_url만 바꾸면 요약 서버 주소도 따라 바뀝니다.
 * workers.dev 주소가 아니면 빈 글자를 돌려줍니다.
 */
export function summaryUrlFromBaseUrl(/** @type {unknown} */ baseUrl) {
  try {
    const { protocol, hostname } = new URL(String(baseUrl));
    const m = /^[a-z0-9-]+\.([a-z0-9-]+)\.workers\.dev$/i.exec(hostname);
    return protocol === 'https:' && m ? `https://${SUMMARY_WORKER}.${m[1]}.workers.dev/v1/summary` : '';
  } catch {
    return '';
  }
}

/** 관리 화면 설정(config.yml 글자)에서 backend의 base_url 값을 찾습니다. */
export function baseUrlFromConfig(/** @type {string} */ yaml) {
  return /^\s+base_url:\s*["']?([^"'\s#]+)/m.exec(yaml)?.[1] ?? '';
}

/** @type {Promise<string> | undefined} */
let summaryUrl;
/** 요약 서버 주소(처음 한 번만 config.yml을 읽음). 찾지 못하면 빈 글자. */
function findSummaryUrl() {
  summaryUrl ??= fetch(new URL('config.yml', location.href))
    .then((r) => (r.ok ? r.text() : ''))
    .then((text) => summaryUrlFromBaseUrl(baseUrlFromConfig(text)))
    .catch(() => '');
  return summaryUrl;
}
const COLLECTION = 'news';
/** 요약 서버를 이만큼만 기다립니다(기사 가져오기 10초 + 요약). */
export const TIMEOUT_MS = 45000;

const BUTTON_ID = 'news-summary-button';
const STATUS_ID = 'news-summary-status';

/**
 * 관리 화면이 저장해 둔 로그인 정보에서 GitHub 토큰을 꺼냅니다(Sveltia CMS가 localStorage에 둠).
 * @param {{ getItem(key: string): string | null }} [storage]
 */
export function readToken(storage = globalThis.localStorage) {
  try {
    const user = JSON.parse(storage?.getItem('sveltia-cms.user') ?? 'null');
    return typeof user?.token === 'string' ? user.token : '';
  } catch {
    return '';
  }
}

/** 요약 서버가 돌려준 오류 코드가 없을 때(연결 실패 등) 보일 글 */
export const NETWORK_ERROR = '요약 서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 눌러 주세요.';

/**
 * 요약 서버에 기사 요약을 부탁합니다. 실패해도 예외를 던지지 않고 message로 알려 줍니다.
 * @param {string} url 기사 주소
 * @param {string} token 관리 화면의 GitHub 토큰
 * @param {string} endpoint 요약 서버 주소(summaryUrlFromBaseUrl)
 * @param {{ fetch?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<{ ok: true, title: string, summary: string } | { ok: false, message: string }>}
 */
export async function requestSummary(url, token, endpoint, { fetch: post = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  try {
    const res = await post(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ url }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && typeof data.title === 'string' && typeof data.summary === 'string') {
      return { ok: true, title: data.title, summary: data.summary };
    }
    return { ok: false, message: typeof data.message === 'string' ? data.message : NETWORK_ERROR };
  } catch {
    return { ok: false, message: NETWORK_ERROR };
  }
}

/**
 * 채울 칸을 고릅니다. 빈 칸, 또는 앞서 이 버튼이 넣고 아무도 고치지 않은 칸만 고릅니다(직접 쓴 글은 그대로).
 * @param {{ title: string, summary: string }} made 서버가 만든 글
 * @param {{ title?: string, body?: string }} current 지금 화면의 값
 * @param {{ title?: string, body?: string }} filled 앞서 이 버튼이 넣은 값
 * @returns {{ fill: { title?: string, body?: string }, kept: Array<'title' | 'body'> }} 채울 칸과, 글이 있어 건너뛴 칸
 */
export function planSummaryFill(made, current, filled) {
  /** @type {{ title?: string, body?: string }} */
  const fill = {};
  /** @type {Array<'title' | 'body'>} */
  const kept = [];
  for (const [k, want] of /** @type {const} */ ([['title', made.title], ['body', made.summary]])) {
    const now = (current[k] ?? '').trim();
    if (now === want.trim()) continue;
    if (now === '' || now === (filled[k] ?? '').trim()) fill[k] = want;
    else kept.push(k);
  }
  return { fill, kept };
}

/** 채운 뒤 버튼 아래에 보일 글 */
export function resultText(
  /** @type {{ title: string, summary: string }} */ made,
  /** @type {string[]} */ done,
  /** @type {string[]} */ kept,
  /** @type {string[]} */ missed,
) {
  const label = (/** @type {string} */ k) => (k === 'title' ? '제목' : '내용');
  const parts = [];
  if (done.length) parts.push(`${done.map(label).join('과 ')}을 채웠습니다. 기사와 맞는지 읽어 보고 고친 뒤 저장해 주세요.`);
  if (kept.length) parts.push(`${kept.map(label).join('과 ')} 칸에는 이미 글이 있어 바꾸지 않았습니다.`);
  if (missed.length) parts.push(`${missed.map(label).join('과 ')} 칸에 넣지 못했습니다.`);
  if (!done.length && !kept.length && !missed.length) parts.push('이미 같은 글이 들어 있습니다.');
  const leftOver = [...kept, ...missed];
  if (leftOver.length) {
    parts.push('만든 글을 아래에 둡니다. 필요하면 복사해 쓰세요.');
    if (leftOver.includes('title')) parts.push(`\n제목: ${made.title}`);
    if (leftOver.includes('body')) parts.push(`\n내용: ${made.summary}`);
  }
  return parts.join(' ');
}

// ───────── 화면에 덧붙이기 ─────────

/** 문자열 칸(제목, 관련 링크)의 입력란 */
const textInput = (/** @type {string} */ key) => {
  const input = editorSection(key)?.querySelector('input[type="text"]');
  return input instanceof HTMLInputElement ? input : null;
};

/** 내용(마크다운) 칸의 글자 편집기 */
const bodyEditor = () => {
  const el = editorSection('body')?.querySelector('[contenteditable="true"]');
  return el instanceof HTMLElement ? el : null;
};

const editorText = (/** @type {HTMLElement | null} */ el) => (el?.innerText ?? '').replace(/\u200b/g, '').trim();

/**
 * 글자 편집기에 글을 넣습니다. 비어 있거나 앞서 이 버튼이 넣은 글만 있을 때 부르므로 모두 골라 바꿉니다.
 * 편집기가 받아들이는 "글자 넣기"(insertText)를 써서, 사람이 붙여 넣은 것처럼 CMS가 내용을 알아차립니다.
 */
async function setEditorText(/** @type {HTMLElement} */ el, /** @type {string} */ text) {
  // 편집기는 커서(선택)를 알아챈 뒤에야 글자를 받습니다. 처음 누를 때는 그 전에 넣으면 무시되므로 몇 번 다시 합니다.
  for (let i = 0; i < 4; i++) {
    el.focus();
    await nextFrame();
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    await nextFrame();
    document.execCommand('insertText', false, text);
    for (let f = 0; f < 5 && editorText(el) !== text.trim(); f++) await nextFrame();
    if (editorText(el) === text.trim()) return true;
  }
  return false;
}

/** 뉴스 편집 화면의 "관련 링크" 칸을 찾아, 처음 보는 칸이면 버튼을 붙입니다. */
function enhanceLinkField() {
  if (!location.hash.startsWith(`#/collections/${COLLECTION}/`)) return;
  const section = editorSection('link');
  const linkInput = textInput('link');
  if (!section || !linkInput || section.querySelector(`#${BUTTON_ID}`)) return;

  document.getElementById(BUTTON_ID)?.remove();
  document.getElementById(STATUS_ID)?.remove();
  const button = document.createElement('button');
  button.id = BUTTON_ID;
  button.type = 'button';
  button.textContent = '링크로 제목·내용 채우기';
  button.title = '관련 링크의 기사를 읽고 빈 제목·내용 칸을 채웁니다(AI 요약). 저장 전에 꼭 읽고 고쳐 주세요.';
  Object.assign(button.style, {
    margin: '6px 0 0', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer',
    border: '1px solid #8aa4c8', background: '#eef3fb', color: '#1d3557', font: '13px/1.4 system-ui, sans-serif',
  });
  const status = document.createElement('p');
  status.id = STATUS_ID;
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  Object.assign(status.style, { margin: '4px 0 0', font: '13px/1.5 system-ui, sans-serif', whiteSpace: 'pre-wrap', minHeight: '1.5em' });
  section.append(button, status);
  const show = (/** @type {string} */ text, /** @type {string} */ color = 'inherit') => {
    status.textContent = text;
    status.style.color = color;
  };

  /** 이 편집 화면에서 버튼이 넣은 값. 그대로 남아 있으면 다시 눌렀을 때 새 글로 바꿉니다. */
  const filled = {};
  button.addEventListener('click', async () => {
    const url = linkInput.value.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return show('관련 링크 칸에 기사 주소(https://...)를 먼저 넣어 주세요.', '#8a5a00');
    const token = readToken();
    if (!token) return show('로그인 정보를 찾지 못했습니다. 관리 화면에 다시 로그인해 주세요.', '#8a5a00');
    const endpoint = await findSummaryUrl();
    if (!endpoint) return show('요약 서버 주소를 찾지 못했습니다(개발용 관리 화면에서는 쓸 수 없습니다). 제목과 내용을 직접 써 주세요.', '#8a5a00');
    button.disabled = true;
    button.style.cursor = 'wait';
    show('기사를 읽고 요약하는 중입니다... (10초쯤 걸립니다)', '#555');
    try {
      const r = await requestSummary(url, token, endpoint);
      if (!r.ok) return show(r.message, '#8a5a00');
      const titleInput = textInput('title');
      const editor = bodyEditor();
      const current = { title: titleInput?.value, body: editorText(editor) };
      const { fill, kept } = planSummaryFill(r, current, filled);
      const done = [];
      const missed = [];
      if (fill.title) {
        if (titleInput) {
          setInputValue(titleInput, fill.title);
          await nextFrame();
        }
        if (titleInput?.value === fill.title) {
          filled.title = fill.title;
          done.push('title');
        } else missed.push('title');
      }
      if (fill.body) {
        if (editor && (await setEditorText(editor, fill.body))) {
          filled.body = fill.body;
          done.push('body');
        } else missed.push('body');
      }
      show(resultText(r, done, kept, missed), missed.length || kept.length ? '#8a5a00' : '#1a6b2f');
    } catch (e) {
      console.warn('[news-summary] 채우지 못했습니다', e);
      show('채우는 중에 문제가 생겼습니다. 제목과 내용을 직접 써 주세요.', '#8a5a00');
    } finally {
      button.disabled = false;
      button.style.cursor = 'pointer';
    }
  });
}

// 관리 화면에서만 붙입니다(테스트에서 불러올 때는 붙이지 않음).
if (/** @type {any} */ (globalThis).CMS && typeof MutationObserver === 'function' && globalThis.document?.body) {
  // 편집 화면은 주소(#/...)만 바뀌며 다시 그려지므로, 화면이 바뀔 때마다 링크 칸을 찾습니다(한 번에 한 번만).
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      enhanceLinkField();
    });
  }).observe(document.body, { childList: true, subtree: true });
}
