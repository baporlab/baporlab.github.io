// 테스트 공용 도구: 임시 폴더에 가짜 사이트 내용을 만들고 스크립트를 그 폴더에서 실행합니다.
import { spawnSync } from 'node:child_process';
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

/** node로 스크립트를 실행합니다. cwd는 임시 폴더라 실제 src/content는 건드리지 않습니다. */
export function runNode(args, cwd) {
  const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

/** 관리 화면 설정(public/admin/config.yml)을 읽어 옵니다. */
export const cms = parse(fs.readFileSync(path.join(ROOT, 'public/admin/config.yml'), 'utf8'));
export const cmsCollection = (name) => cms.collections.find((c) => c.name === name);
export const cmsField = (col, name) => cmsCollection(col).fields.find((f) => f.name === name);
