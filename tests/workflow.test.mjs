// 기능: 배포 워크플로(.github/workflows/deploy.yml) — 언제 배포되고, 무엇을 할 권한이 있는지
// GitHub에서만 도는 파일이라 로컬에서 실행해 볼 수 없습니다. 대신 지켜야 할 조건을 여기서 확인합니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { ROOT } from './helpers.mjs';

const dir = path.join(ROOT, '.github/workflows');
const workflows = fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).map((f) => ({ file: f, ...parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));
const wf = workflows.find((w) => w.file === 'deploy.yml');
const steps = wf.jobs.build.steps;
const fillSteps = wf.jobs.autofill.steps;
const find = (list, name) => list.find((s) => (s.name ?? s.uses ?? s.run).includes(name));
const step = (name) => find(steps, name);
const fillStep = (name) => find(fillSteps, name);
const index = (name) => steps.indexOf(step(name));
const fillIndex = (name) => fillSteps.indexOf(fillStep(name));
const MASTER_ONLY = "github.ref == 'refs/heads/master' && github.event_name != 'pull_request'";

test('배포: 푸시로 실행되는 브랜치는 master뿐이다 (개발 브랜치를 푸시해도 배포되지 않음)', () => {
  for (const w of workflows) {
    if (w.on?.push === undefined) continue;
    assert.deepEqual(w.on.push?.branches, ['master'], `${w.file}: push 조건에 master 말고 다른 브랜치가 있거나 브랜치 제한이 없습니다`);
  }
});

test('배포: 실제 사이트에 올리는 단계는 master에서만, PR이 아닐 때만 실행된다', () => {
  assert.ok(wf.jobs.deploy.if.includes(MASTER_ONLY));
  assert.equal(step('upload-pages-artifact').if, MASTER_ONLY);
  assert.deepEqual([wf.jobs.deploy.needs].flat(), ['build'], '빌드가 성공해야 배포합니다');
  // 앞의 작업(due 등)이 건너뛰어져도 배포해야 하므로, 기본 success() 대신 빌드 결과를 직접 봅니다.
  assert.match(wf.jobs.deploy.if, /!cancelled\(\)/);
  assert.match(wf.jobs.deploy.if, /needs\.build\.result == 'success'/);
});

test('조건: 앞 작업이 건너뛰어질 수 있는 작업은 모두 상태 함수(!cancelled())로 조건을 직접 정한다', () => {
  // 조건에 상태 함수가 없으면 GitHub이 success()를 붙여, 앞쪽 어느 작업이든 건너뛰어지면 이 작업도 건너뜁니다.
  for (const [name, job] of Object.entries(wf.jobs)) {
    if (!job.needs) continue;
    assert.match(String(job.if ?? ''), /!cancelled\(\)|always\(\)/, `${name}: 앞 작업이 건너뛰어지면 함께 건너뜁니다`);
  }
});

test('권한: 기본은 읽기만이고, 쓰기 권한은 master에서만 도는 작업에만 있다', () => {
  assert.deepEqual(wf.permissions, { contents: 'read' });
  assert.deepEqual(wf.jobs.autofill.permissions, { contents: 'write' });
  assert.deepEqual(wf.jobs.build.permissions, { contents: 'read' }, 'PR에서도 도는 빌드 작업에는 쓰기 권한을 주지 않습니다');
  assert.deepEqual(wf.jobs.deploy.permissions, { pages: 'write', 'id-token': 'write' });
  const build = step('actions/checkout');
  assert.equal(build.with?.['persist-credentials'], false, '빌드 작업은 저장소 접속 정보를 남기지 않습니다');
});

test('예약 게시: 매시간 예약 실행이 있고, 새로 게시할 공고가 있을 때만 빌드·배포한다', () => {
  const crons = (wf.on.schedule ?? []).map((s) => s.cron);
  assert.deepEqual(crons, ['17 * * * *'], '매시간(17분) 한 번');
  const due = wf.jobs.due;
  assert.equal(due.if, "github.event_name == 'schedule'");
  assert.deepEqual(due.permissions, { contents: 'read' });
  assert.equal(due.outputs.build, '${{ steps.check.outputs.build }}');
  const check = due.steps.find((s) => s.id === 'check');
  assert.equal(check.run, 'node scripts/scheduled-openings.mjs');
  assert.ok(!due.steps.some((s) => /npm (ci|install)/.test(s.run ?? '')), '판단 작업은 설치 없이 빨리 끝나야 합니다');
  const gate = "(github.event_name != 'schedule' || needs.due.outputs.build == 'true')";
  for (const name of ['autofill', 'build']) {
    assert.ok([wf.jobs[name].needs].flat().includes('due'), `${name}가 due를 기다리지 않습니다`);
    assert.ok(wf.jobs[name].if.includes(gate), `${name}가 예약 실행 때 할 일이 없어도 돕니다`);
    assert.match(wf.jobs[name].if, /!cancelled\(\)/, `${name}: due를 건너뛰는 푸시 때도 돌아야 합니다`);
  }
  assert.deepEqual([wf.jobs.deploy.needs].flat(), ['build'], '배포는 빌드가 될 때만');
});

test('권한: 저장소에 쓰는 작업이 있는 곳은 모두 master 전용이다', () => {
  for (const [name, job] of Object.entries(wf.jobs)) {
    const p = job.permissions ?? {};
    if (Object.values(p).includes('write')) assert.ok(job.if?.includes(MASTER_ONLY), `${name} 작업은 쓰기 권한이 있는데 PR에서도 돕니다`);
  }
});

test('시간 제한: 모든 작업에 시간 제한이 있다 (외부 서비스가 멈춰도 오래 붙잡히지 않음)', () => {
  for (const [name, job] of Object.entries(wf.jobs)) {
    assert.ok(Number.isInteger(job['timeout-minutes']) && job['timeout-minutes'] <= 30, `${name} 작업에 30분 이하의 시간 제한이 없습니다`);
  }
});

test('논문 정보 자동 입력: Crossref 조회와 봇 커밋은 master에서만 하고 PR에서는 하지 않는다', () => {
  assert.ok(wf.jobs.autofill.if.includes(MASTER_ONLY));
  assert.ok(fillStep('DOI 정보 자동 입력'), 'autofill 작업에 DOI 자동 입력 단계가 없습니다');
  assert.ok(fillStep('자동 입력 결과 커밋'), 'autofill 작업에 커밋 단계가 없습니다');
  for (const name of ['DOI 정보 자동 입력', '자동 입력 결과 커밋', 'fill-doi']) {
    assert.equal(steps.find((s) => (s.name ?? s.run ?? '').includes(name)), undefined, `빌드 작업에 ${name} 단계가 남아 있습니다`);
  }
});

test('논문 정보 자동 입력: 빌드는 자동 입력이 끝난 커밋을 받고, 자동 입력이 실패하면 빌드하지 않는다', () => {
  assert.deepEqual([wf.jobs.build.needs].flat(), ['due', 'autofill']);
  // PR에서는 autofill이 건너뛰어지므로(skipped) 그때도 빌드해야 합니다.
  assert.match(wf.jobs.build.if, /needs\.autofill\.result == 'success'/);
  assert.match(wf.jobs.build.if, /needs\.autofill\.result == 'skipped'/);
  assert.match(wf.jobs.build.if, /!cancelled\(\)/);
  assert.doesNotMatch(wf.jobs.build.if, /always\(\)/, 'always()는 autofill이 실패해도 빌드합니다');
  assert.equal(step('actions/checkout').with.ref, '${{ needs.autofill.outputs.sha }}');
  assert.equal(wf.jobs.autofill.outputs.sha, '${{ steps.result.outputs.sha }}');
  const result = fillSteps.find((s) => s.id === 'result');
  assert.match(result.run, /git rev-parse HEAD/);
  assert.match(result.run, /GITHUB_OUTPUT/);
  const order = ['npm ci', 'DOI 정보 자동 입력', '자동 입력 결과 커밋', '빌드할 커밋 넘기기'].map(fillIndex);
  assert.ok(order.every((i) => i >= 0), '이름이 바뀐 단계가 있습니다');
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('논문 정보 자동 입력: 봇은 논문 폴더만 커밋하고, 강제 푸시 없이 지금 브랜치에만 올린다', () => {
  const run = fillStep('자동 입력 결과 커밋').run;
  assert.match(run, /git add src\/content\/publications\n/);
  assert.match(run, /git push origin "HEAD:\$\{GITHUB_REF_NAME\}"/);
  assert.doesNotMatch(run, /--force|-f\b|git add (-A|\.|--all)/);
});

test('순서: 콘텐츠 검사·빌드 → 코드 검사 → 올리기', () => {
  const order = ['npm ci', '콘텐츠 검사 & 사이트 빌드', '코드 검사', 'upload-pages-artifact'].map(index);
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

test('빌드: 사진 변환 결과(node_modules/.astro/assets)를 npm ci 뒤, 빌드 전에 캐시에서 받는다', () => {
  const cache = step('사진 변환 결과 캐시');
  assert.ok(cache, '빌드 작업에 사진 캐시 단계가 없습니다');
  assert.match(cache.uses, /^actions\/cache@/);
  assert.equal(cache.with.path, 'node_modules/.astro/assets');
  assert.match(cache.with.key, /hashFiles\('src\/assets\/images\/\*\*'\)/, '사진이 바뀌면 키도 바뀌어야 합니다');
  assert.match(cache.with.key, /hashFiles\('package-lock\.json'\)/, 'Astro 판이 바뀌면 키도 바뀌어야 합니다');
  assert.ok(index('npm ci') < index('사진 변환 결과 캐시') && index('사진 변환 결과 캐시') < index('콘텐츠 검사'), 'npm ci → 캐시 → 빌드 순서여야 합니다');
});

test('보안: 모든 워크플로의 Actions는 커밋 SHA(40자리)로 고정하고 뒤에 판 주석을 단다', () => {
  for (const f of fs.readdirSync(dir).filter((x) => /\.ya?ml$/.test(x))) {
    const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter((l) => /^\s*(-\s+)?uses:/.test(l));
    assert.ok(lines.length > 0, `${f}: uses가 없습니다`);
    for (const l of lines) assert.match(l, /uses: [\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/, `${f}: ${l.trim()}`);
  }
});

test('Node 버전: package.json engines의 최소 버전이 설치되는 모든 의존성의 Node 요구 범위를 만족한다 (engine-strict라 어긋나면 설치가 멈춤)', () => {
  const semver = createRequire(path.join(ROOT, 'package.json'))('semver');
  const min = semver.minVersion(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).engines.node);
  const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'));
  for (const [name, p] of Object.entries(lock.packages)) {
    const range = p.engines?.node;
    if (!name || p.optional || typeof range !== 'string') continue; // 선택 의존성(다른 OS용)은 맞지 않으면 건너뜀
    assert.ok(semver.satisfies(min, range), `${name}: Node ${range}를 요구하는데 engines 최소 버전은 ${min}입니다`);
  }
});

test('Node 버전: 워크플로는 .nvmrc를 읽고, .nvmrc와 package.json engines의 주 버전이 같다', () => {
  assert.equal(step('setup-node').with['node-version-file'], '.nvmrc');
  assert.equal(fillStep('setup-node').with['node-version-file'], '.nvmrc');
  const nvmrc = Number(fs.readFileSync(path.join(ROOT, '.nvmrc'), 'utf8').trim().split('.')[0]);
  const min = Number(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).engines.node.match(/\d+/)[0]);
  assert.equal(nvmrc, min, `.nvmrc(${nvmrc})와 engines 최소 버전(${min})이 다릅니다`);
  assert.match(fs.readFileSync(path.join(ROOT, '.npmrc'), 'utf8'), /^engine-strict=true$/m, '.npmrc에 engine-strict=true가 없습니다');
});
