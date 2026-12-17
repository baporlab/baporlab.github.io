// 테스트 공용 도구: 임시 폴더에 가짜 사이트 내용을 만들고 스크립트를 그 폴더에서 실행합니다.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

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
  for (const k of ['GITHUB_ACTIONS', 'GITHUB_STEP_SUMMARY', 'CROSSREF_API', 'CROSSREF_RETRY_MS']) delete env[k];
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
export const cmsCollection = (name) => cms.collections.find((c) => c.name === name);
export const cmsField = (col, name) => cmsCollection(col).fields.find((f) => f.name === name);

/** 실제 내용 폴더(src/content/<dir>)의 파일을 모두 읽어 [{ file, data, body }]로 돌려줍니다. */
export function readContent(dir) {
  const full = path.join(ROOT, 'src/content', dir);
  return fs
    .readdirSync(full)
    .filter((f) => /\.(ya?ml|md)$/.test(f))
    .map((f) => {
      const raw = fs.readFileSync(path.join(full, f), 'utf8');
      if (!f.endsWith('.md')) return { file: `${dir}/${f}`, data: parse(raw) ?? {}, body: '' };
      const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
      return { file: `${dir}/${f}`, data: parse(m?.[1] ?? '') ?? {}, body: (m?.[2] ?? '').trim() };
    });
}
