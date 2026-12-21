// 기능: 의존성 새 버전 알림(.github/dependabot.yml) — 무엇을, 얼마나 자주 확인하는지
// GitHub에서만 도는 설정이라 로컬에서 실행해 볼 수 없습니다. 대신 지켜야 할 조건을 여기서 확인합니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { ROOT } from './helpers.mjs';

const config = parse(fs.readFileSync(path.join(ROOT, '.github/dependabot.yml'), 'utf8'));
const update = (eco) => config.updates.find((u) => u['package-ecosystem'] === eco);

test('npm 패키지와 GitHub Actions를 모두 매주 확인한다', () => {
  assert.equal(config.version, 2);
  for (const eco of ['npm', 'github-actions']) {
    const u = update(eco);
    assert.ok(u, `${eco} 확인 설정이 없습니다`);
    assert.equal(u.directory, '/');
    assert.equal(u.schedule.interval, 'weekly');
    assert.ok(u['open-pull-requests-limit'] > 0 && u['open-pull-requests-limit'] <= 5, `${eco}: 한 번에 열리는 PR 수를 5개 이하로 둡니다`);
  }
});

test('PR은 master를 대상으로 하고(배포는 사람이 합칠 때만), 큰 판올림은 묶지 않는다', () => {
  for (const u of config.updates) assert.equal(u['target-branch'], undefined, '기본 브랜치(master) 말고 다른 곳을 대상으로 하지 않습니다');
  const groups = Object.values(update('npm').groups ?? {});
  assert.ok(groups.length > 0, '작은 판올림은 PR 하나로 묶습니다');
  for (const g of groups) assert.ok(!(g['update-types'] ?? []).includes('major'), 'astro 같은 큰 판올림은 따로 확인합니다');
});

test('typescript는 주판(major) 올림만 무시하고, 작은 판올림은 계속 받는다 (지원되면 지울 것)', () => {
  const ignores = update('npm').ignore ?? [];
  const ts = ignores.filter((i) => i['dependency-name'] === 'typescript');
  assert.equal(ts.length, 1);
  assert.deepEqual(ts[0]['update-types'], ['version-update:semver-major'], 'typescript의 작은 판올림까지 막지 않습니다');
  for (const i of ignores) assert.ok(i['update-types']?.length, `${i['dependency-name']}: 모든 판올림을 무시하지 않습니다`);
});
