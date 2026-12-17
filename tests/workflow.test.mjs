// 기능: 배포 워크플로(.github/workflows/deploy.yml) — 언제 배포되고, 무엇을 할 권한이 있는지
// GitHub에서만 도는 파일이라 로컬에서 실행해 볼 수 없습니다. 대신 지켜야 할 조건을 여기서 확인합니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { ROOT } from './helpers.mjs';

const dir = path.join(ROOT, '.github/workflows');
const workflows = fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).map((f) => ({ file: f, ...parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));
const wf = workflows.find((w) => w.file === 'deploy.yml');
const steps = wf.jobs.build.steps;
const step = (name) => steps.find((s) => (s.name ?? s.uses ?? s.run).includes(name));
const index = (name) => steps.indexOf(step(name));
const MASTER_ONLY = "github.ref == 'refs/heads/master' && github.event_name != 'pull_request'";

test('배포: 푸시로 실행되는 브랜치는 master뿐이다 (개발 브랜치를 푸시해도 배포되지 않음)', () => {
  for (const w of workflows) {
    if (w.on?.push === undefined) continue;
    assert.deepEqual(w.on.push?.branches, ['master'], `${w.file}: push 조건에 master 말고 다른 브랜치가 있거나 브랜치 제한이 없습니다`);
  }
});

test('배포: 실제 사이트에 올리는 단계는 master에서만, PR이 아닐 때만 실행된다', () => {
  assert.equal(wf.jobs.deploy.if, MASTER_ONLY);
  assert.equal(step('upload-pages-artifact').if, MASTER_ONLY);
  assert.deepEqual([wf.jobs.deploy.needs].flat(), ['build'], '빌드가 성공해야 배포합니다');
});

test('권한: 기본은 읽기만이고, 쓰기 권한은 필요한 작업에만 있다', () => {
  assert.deepEqual(wf.permissions, { contents: 'read' });
  assert.deepEqual(wf.jobs.build.permissions, { contents: 'write' });
  assert.deepEqual(wf.jobs.deploy.permissions, { pages: 'write', 'id-token': 'write' });
});

test('논문 정보 자동 입력: Crossref 조회와 봇 커밋은 master에서만 하고 PR에서는 하지 않는다', () => {
  assert.equal(step('DOI 정보 자동 입력').if, MASTER_ONLY);
  assert.equal(step('자동 입력 결과 커밋').if, MASTER_ONLY);
});

test('논문 정보 자동 입력: 봇은 논문 폴더만 커밋하고, 강제 푸시 없이 지금 브랜치에만 올린다', () => {
  const run = step('자동 입력 결과 커밋').run;
  assert.match(run, /git add src\/content\/publications\n/);
  assert.match(run, /git push origin "HEAD:\$\{GITHUB_REF_NAME\}"/);
  assert.doesNotMatch(run, /--force|-f\b|git add (-A|\.|--all)/);
});

test('순서: 자동 입력 → 커밋 → 콘텐츠 검사·빌드 → 코드 검사 → 올리기', () => {
  const order = ['npm ci', 'DOI 정보 자동 입력', '자동 입력 결과 커밋', '콘텐츠 검사 & 사이트 빌드', '코드 검사', 'upload-pages-artifact'].map(index);
  assert.ok(order.every((i) => i >= 0), '이름이 바뀐 단계가 있습니다');
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('테스트: 코드 테스트는 배포를 막고, 실제 내용에 기대는 테스트는 master에서 배포를 막지 않는다', () => {
  // 담당자가 관리 화면에서 저장한 내용 때문에 테스트가 실패해 사이트가 갱신되지 않는 일을 막습니다.
  assert.match(step('코드 검사').run, /npm run test:code/);
  assert.doesNotMatch(step('코드 검사').run, /npm test\b|test:live/, '코드 검사 단계에서 실제 내용 테스트를 돌리면 내용 때문에 배포가 막힐 수 있습니다');
  assert.equal(step('코드 검사')['continue-on-error'], undefined);
  const live = step('실제 내용으로 페이지 확인');
  assert.match(live.run, /npm run test:live/);
  assert.equal(live['continue-on-error'], "${{ github.event_name != 'pull_request' }}");
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.match(pkg.scripts['test:code'], /"tests\/\*\.test\.mjs"/);
  assert.match(pkg.scripts['test:live'], /"tests\/live\/\*\.test\.mjs"/);
});

test('Node 버전: 워크플로는 .nvmrc를 읽고, .nvmrc는 package.json의 최소 버전 이상이다', () => {
  assert.equal(step('setup-node').with['node-version-file'], '.nvmrc');
  const nvmrc = Number(fs.readFileSync(path.join(ROOT, '.nvmrc'), 'utf8').trim().split('.')[0]);
  const min = Number(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).engines.node.match(/\d+/)[0]);
  assert.ok(nvmrc >= min, `.nvmrc(${nvmrc})가 engines 최소 버전(${min})보다 낮습니다`);
});
