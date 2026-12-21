// 기능: 푸시 전 자동 점검(.githooks/pre-push) — 점검이 통과해야 푸시되고, master로 바로 푸시하는 것은 막는다
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ROOT } from './helpers.mjs';

const HOOK = path.join(ROOT, '.githooks/pre-push');
const SHA = 'a'.repeat(40);
const ZERO = '0'.repeat(40);

/** git이 hook에 넘기는 것과 같은 모양으로 실행합니다. verify에는 진짜 점검 대신 가벼운 명령을 넣습니다. */
function push(lines, { verify = 'true', env = {} } = {}) {
  const clean = { ...process.env, PRE_PUSH_VERIFY_CMD: verify, ...env };
  if (!('ALLOW_MASTER_PUSH' in env)) delete clean.ALLOW_MASTER_PUSH;
  const r = spawnSync('sh', [HOOK, 'origin', 'https://example.org/repo.git'], { input: lines.join('\n') + '\n', encoding: 'utf8', env: clean });
  return { code: r.status, err: r.stderr };
}

test('hook 파일이 실행할 수 있는 상태다', () => {
  assert.ok(fs.statSync(HOOK).mode & 0o111, '.githooks/pre-push 에 실행 권한이 없습니다 (chmod +x)');
});

test('개발 브랜치 푸시: 점검이 통과하면 푸시된다', () => {
  const r = push([`refs/heads/refactor ${SHA} refs/heads/refactor ${ZERO}`]);
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /푸시 전 점검/);
});

test('개발 브랜치 푸시: 점검이 실패하면 푸시하지 않는다', () => {
  const r = push([`refs/heads/refactor ${SHA} refs/heads/refactor ${ZERO}`], { verify: 'false' });
  assert.equal(r.code, 1);
  assert.match(r.err, /점검에 실패해 푸시하지 않았습니다/);
});

test('master로 바로 푸시하면 점검을 돌리기도 전에 막는다', () => {
  const marker = path.join(ROOT, 'node_modules/.hook-test-marker');
  fs.rmSync(marker, { force: true });
  const r = push([`refs/heads/refactor ${SHA} refs/heads/master ${SHA}`], { verify: `touch ${marker}` });
  assert.equal(r.code, 1);
  assert.match(r.err, /master에 바로 푸시하면 실제 사이트에 배포됩니다/);
  assert.equal(fs.existsSync(marker), false, '막을 때는 점검을 실행하지 않아야 합니다');
});

test('여러 브랜치를 한꺼번에 푸시할 때 master가 섞여 있으면 막는다', () => {
  const r = push([`refs/heads/refactor ${SHA} refs/heads/refactor ${ZERO}`, `refs/heads/master ${SHA} refs/heads/master ${SHA}`]);
  assert.equal(r.code, 1);
});

test('ALLOW_MASTER_PUSH=1 을 주면 master 푸시도 점검 뒤에 된다', () => {
  const r = push([`refs/heads/master ${SHA} refs/heads/master ${SHA}`], { env: { ALLOW_MASTER_PUSH: '1' } });
  assert.equal(r.code, 0, r.err);
});

test('브랜치를 지우는 푸시와 보낼 것이 없는 푸시는 점검 없이 지나간다', () => {
  assert.equal(push([`(delete) ${ZERO} refs/heads/old-branch ${SHA}`], { verify: 'false' }).code, 0);
  assert.equal(push([], { verify: 'false' }).code, 0);
});

test('package.json: hook을 켜는 명령(npm run hooks)과 한 번에 점검하는 명령(npm run verify)이 있다', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.hooks, 'git config core.hooksPath .githooks');
  for (const part of ['lint', 'typecheck', 'test', 'build']) assert.ok(pkg.scripts.verify.includes(part), `verify에 ${part}가 빠졌습니다`);
});

test('package.json: verify는 빌드를 테스트보다 먼저 한다 (dist/가 없는 새 폴더에서도 통과)', () => {
  const steps = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts.verify.split('&&').map((s) => s.trim());
  assert.ok(steps.indexOf('npm run build') >= 0 && steps.indexOf('npm run build') < steps.indexOf('npm test'), `verify 순서: ${steps.join(' → ')}`);
});
