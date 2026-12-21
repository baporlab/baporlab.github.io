// 기능: 개발 문서(AGENTS.md, CLAUDE.md) — 적어 둔 파일과 명령이 실제로 있는지
// 파일을 옮기거나 이름을 바꾸고 문서를 고치지 않으면 여기서 알려 줍니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ROOT } from './helpers.mjs';

const agents = fs.readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8');
const quoted = [...agents.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

test('AGENTS.md에 적은 파일과 폴더가 모두 있다', () => {
  const paths = quoted.filter((q) => /^[\w.-]+(\/[\w.-]*)*$/.test(q) && (q.includes('/') || /\.\w+$/.test(q)));
  assert.ok(paths.length >= 10, '파일 경로를 찾지 못했습니다');
  // 빌드·설치 때 생기는 폴더는 새로 받은 폴더에는 없으므로 검사하지 않습니다.
  const generated = /^(dist|node_modules|\.astro)(\/|$)/;
  for (const p of paths.filter((q) => !generated.test(q))) assert.ok(fs.existsSync(path.join(ROOT, p)), `AGENTS.md: ${p} 가 없습니다`);
});

test('AGENTS.md에 적은 npm 명령이 package.json에 있다', () => {
  const scripts = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts;
  const runs = quoted.flatMap((q) => [...q.matchAll(/npm run ([\w:-]+)/g)].map((m) => m[1]));
  assert.ok(runs.length > 0);
  for (const r of runs) assert.ok(scripts[r], `AGENTS.md: npm run ${r} 이 package.json에 없습니다`);
});

test('CLAUDE.md는 AGENTS.md를 불러온다 (규칙은 한 곳에만)', () => {
  assert.equal(fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8').trim(), '@AGENTS.md');
});
