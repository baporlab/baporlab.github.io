// 테스트 공용 도구: 임시 폴더에 가짜 사이트 내용을 만들고 스크립트를 그 폴더에서 실행합니다.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { keepContent } from '../src/lib/dev-content.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** files: { '상대/경로': '내용' } 를 임시 폴더에 쓰고 그 폴더 경로를 돌려줍니다. */
export function makeSite(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'baporlab-test-'));
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(dir, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  return dir;
}

export const removeSite = (dir) => fs.rmSync(dir, { recursive: true, force: true });

// 테스트가 GitHub Actions 안에서 돌아도 가짜 내용의 알림·요약이 실제 실행 화면에 섞이지 않게 뺍니다.
function cleanEnv(extra = {}) {
  const env = { ...process.env };
  for (const k of ['GITHUB_ACTIONS', 'GITHUB_STEP_SUMMARY', 'CROSSREF_API', 'CROSSREF_RETRY_MS', 'CROSSREF_TIMEOUT_MS', 'GA_MEASUREMENT_ID', 'ANALYTICS']) delete env[k];
  return { ...env, ...extra };
}

/** node로 스크립트를 실행합니다. cwd는 임시 폴더라 실제 src/content는 건드리지 않습니다. */
export function runNode(args, cwd, env) {
  const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', env: cleanEnv(env) });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

/** runNode와 같지만 기다리는 동안 이 프로세스가 멈추지 않습니다(테스트 안의 가짜 서버가 응답해야 할 때). */
export function runNodeAsync(args, cwd, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd, env: cleanEnv(env) });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, out, err }));
  });
}

/** 관리 화면 설정(public/admin/config.yml)을 읽어 옵니다. */
export const cms = parse(fs.readFileSync(path.join(ROOT, 'public/admin/config.yml'), 'utf8'));
/** 메뉴에 나오는 순서대로의 이름 목록 (구분선은 '-') */
export const cmsMenu = cms.collections.map((c) => (c.divider ? '-' : c.name));
export const cmsCollection = (name) => cms.collections.find((c) => c.name === name);
export const cmsField = (col, name) => cmsCollection(col).fields.find((f) => f.name === name);

/** 실제 내용 폴더(src/content/<dir>)의 파일을 모두 읽어 [{ file, data, body }]로 돌려줍니다. */
export function readContent(dir) {
  const full = path.join(ROOT, 'src/content', dir);
  return fs
    .readdirSync(full)
    .filter((f) => /\.(ya?ml|md)$/.test(f) && keepContent(f))
    .map((f) => {
      const raw = fs.readFileSync(path.join(full, f), 'utf8');
      if (!f.endsWith('.md')) return { file: `${dir}/${f}`, data: parse(raw) ?? {}, body: '' };
      const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
      return { file: `${dir}/${f}`, data: parse(m?.[1] ?? '') ?? {}, body: (m?.[2] ?? '').trim() };
    });
}

// ───────── 사이트를 실제로 빌드해 결과(HTML)를 살펴보는 도구 ─────────

const ASTRO = path.join(ROOT, 'node_modules/astro/bin/astro.mjs');

/**
 * 사이트를 임시 폴더에 빌드하고 그 폴더(dist) 경로를 돌려줍니다. 다 쓰면 removeSite(결과.root)로 지웁니다.
 * - 인자가 없으면 실제 내용 그대로 빌드합니다.
 * - files를 주면 프로젝트를 임시 폴더에 복사한 뒤 그 파일들을 더하거나(내용) 지우고(null) 빌드합니다.
 *   실제 src/content는 건드리지 않으므로, 시험용 글을 마음껏 넣어 볼 수 있습니다.
 * - env로 빌드에만 쓸 환경값을 더 넘길 수 있습니다(예: { HIDE_DEV_CONTENT: '1' }).
 */
export function buildSite(files, env = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'baporlab-build-'));
  let cwd = ROOT;
  let dist = path.join(root, 'dist');
  if (files) {
    cwd = path.join(root, 'site');
    dist = path.join(cwd, 'dist');
    fs.mkdirSync(cwd);
    for (const name of ['src', 'public', 'scripts', 'astro.config.mjs', 'tsconfig.json', 'package.json']) {
      // 시험용 내용(-dev)은 npm run verify 때 복사하지 않습니다(src/lib/dev-content.mjs).
      fs.cpSync(path.join(ROOT, name), path.join(cwd, name), { recursive: true, filter: (src) => !src.includes(`${path.sep}content${path.sep}`) || keepContent(src) });
    }
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(cwd, 'node_modules'), 'dir');
    // 빌드 캐시를 따로 둡니다. 같이 쓰면 동시에 도는 다른 빌드와 내용 목록이 섞입니다.
    // 다만 작게 만든 이미지는 파일 내용으로 이름이 정해져 섞일 일이 없으므로 함께 씁니다(매번 새로 만들면 느림).
    const images = path.join(ROOT, 'node_modules/.astro/assets');
    fs.mkdirSync(images, { recursive: true });
    fs.mkdirSync(path.join(cwd, '.cache'));
    fs.symlinkSync(images, path.join(cwd, '.cache/assets'), 'dir');
    fs.renameSync(path.join(cwd, 'astro.config.mjs'), path.join(cwd, 'astro.config.base.mjs'));
    fs.writeFileSync(path.join(cwd, 'astro.config.mjs'), "import base from './astro.config.base.mjs';\nexport default { ...base, cacheDir: './.cache' };\n");
    for (const [rel, text] of Object.entries(files)) {
      const file = path.join(cwd, rel);
      if (text === null) fs.rmSync(file, { recursive: true, force: true });
      else {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, text);
      }
    }
  }
  const r = spawnSync(process.execPath, [ASTRO, 'build', '--outDir', dist], { cwd, encoding: 'utf8', env: cleanEnv({ ASTRO_TELEMETRY_DISABLED: '1', ...env }) });
  if (r.status !== 0) {
    removeSite(root);
    throw new Error(`사이트 빌드 실패:\n${r.stdout}\n${r.stderr}`);
  }
  return { root, dist, log: `${r.stdout}\n${r.stderr}`, page: (url) => fs.readFileSync(pageFile(dist, url), 'utf8') };
}

/** 주소(/team/)에 해당하는 dist 안의 파일 경로. 없으면 undefined */
export function pageFile(dist, url) {
  const clean = decodeURI(url.split('#')[0].split('?')[0]);
  const candidates = [path.join(dist, clean), path.join(dist, clean, 'index.html'), path.join(dist, `${clean}.html`)];
  return candidates.find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** HTML의 문자 표기(&amp; &#39; 등)를 원래 글자로 */
export const decodeHtml = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
    e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENTITIES[e.toLowerCase()] ?? m),
  );

/** HTML에서 눈에 보이는 글자만 뽑아 공백을 하나로 줄입니다. */
export const textOf = (html) =>
  decodeHtml(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** 글자 비교용: 공백을 하나로 줄입니다. */
export const squash = (s) => String(s).replace(/\s+/g, ' ').trim();

/** HTML에서 <name …> 태그를 모두 찾아 속성을 { 이름: 값 }으로 돌려줍니다. */
export function tags(html, name) {
  const out = [];
  for (const m of html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'gi'))) {
    const attrs = {};
    for (const a of m[1].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) attrs[a[1].toLowerCase()] = decodeHtml(a[2] ?? a[3] ?? a[4] ?? '');
    out.push(attrs);
  }
  return out;
}

/** 처음 나오는 <tag class="…cls…"> … </tag> 안쪽 HTML (같은 태그가 겹치지 않는 단순한 경우용) */
export function inner(html, tag, cls) {
  const m = html.match(new RegExp(`<${tag}\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m?.[1] ?? '';
}
