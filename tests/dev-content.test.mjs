// 기능: 시험용 내용 파일(이름 끝 -dev) — git에 올라가지 않고, 내 컴퓨터 빌드에는 보이며, npm run verify에서는 빠진다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { DEV_CONTENT_GLOB, isDevContent } from '../src/lib/dev-content.mjs';
import { ROOT, buildSite, removeSite, runNode } from './helpers.mjs';

const D = 'src/content/openings';
const post = (title) => `---\ntitle: ${title}\nposition: intern\ndeadline: 2099-12-31\npublished: true\n---\n\n본문\n`;

test('시험용 파일 이름: 확장자 바로 앞이 -dev인 파일만 시험용이다', () => {
  for (const f of ['test-intern-closed-dev.md', 'src/content/publications/10.3390-ijms20133328-dev.yml', '2026-12-21-abc-dev.md', '/src/content/openings/x-dev.md']) assert.ok(isDevContent(f), f);
  for (const f of ['test-intern-closed.md', 'devices.yml', 'my-dev-note.md', 'x-dev.md/y.md', 'x-dev']) assert.ok(!isDevContent(f), f);
  assert.equal(DEV_CONTENT_GLOB, '!**/*-dev.*');
});

test('git: 내용 폴더 어디에 둔 -dev 파일이든 올라가지 않는다(.gitignore)', () => {
  const ignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  assert.match(ignore, /^src\/content\/\*\*\/\*-dev\.\*$/m);
});

test('package.json: verify는 시험용 파일을 빼고(HIDE_DEV_CONTENT=1) 점검한다', () => {
  const verify = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts.verify;
  assert.match(verify, /^export HIDE_DEV_CONTENT=1 && /);
});

test('입력 검사: verify 때는 시험용 파일의 오류를 보지 않고, 평소에는 본다', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dev-content-'));
  try {
    fs.mkdirSync(path.join(root, D), { recursive: true });
    fs.writeFileSync(path.join(root, D, 'broken-dev.md'), '---\nposition: intern\n---\n');
    const script = path.join(ROOT, 'scripts/check-content.mjs');
    const hidden = runNode([script], root, { HIDE_DEV_CONTENT: '1' });
    assert.equal(hidden.code, 0, hidden.err);
    const shown = runNode([script], root, { HIDE_DEV_CONTENT: '0' });
    assert.notEqual(shown.code, 0);
    assert.match(shown.err, /broken-dev\.md: 공고 제목이 비어 있습니다/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

let shown;
let hidden;
before(() => {
  const files = { [D]: null, [`${D}/real.md`]: post('ZZ 실제 공고'), [`${D}/trial-dev.md`]: post('ZZ 시험용 공고') };
  shown = buildSite(files, { HIDE_DEV_CONTENT: '0' });
  hidden = buildSite(files, { HIDE_DEV_CONTENT: '1' });
});
after(() => {
  if (shown) removeSite(shown.root);
  if (hidden) removeSite(hidden.root);
});

test('빌드: 평소에는 시험용 공고도 보이고, verify 때는 빠진다', () => {
  assert.ok(shown.page('/vacancies/').includes('ZZ 시험용 공고'));
  assert.ok(fs.existsSync(path.join(shown.dist, 'vacancies/trial-dev/index.html')));
  assert.ok(hidden.page('/vacancies/').includes('ZZ 실제 공고'));
  assert.ok(!hidden.page('/vacancies/').includes('ZZ 시험용 공고'));
  assert.ok(!fs.existsSync(path.join(hidden.dist, 'vacancies/trial-dev/index.html')));
  assert.ok(!fs.readFileSync(path.join(hidden.dist, 'sitemap.xml'), 'utf8').includes('trial-dev'));
});
