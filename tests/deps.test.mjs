// 기능: 의존성 덮어쓰기(package.json의 overrides) — 보안 수정판으로 올린 패키지가 실제로 깔리고, 그것을 쓰는 도구가 여전히 동작하는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { ROOT } from './helpers.mjs';

const require = createRequire(path.join(ROOT, 'package.json'));
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

test('css-what: 취약점(GHSA-4x64-245j-54h4 등)이 고쳐진 8.1.0 이상이 깔린다 (svgo가 7을 원해도 덮어씀)', () => {
  assert.equal(pkg.overrides?.['css-what'], '^8.1.0');
  const installed = JSON.parse(fs.readFileSync(require.resolve('css-what/package.json'), 'utf8')).version;
  const [major, minor] = installed.split('.').map(Number);
  assert.ok(major > 8 || (major === 8 && minor >= 1), `깔린 css-what ${installed}`);
});

test('svgo: 덮어쓴 css-what으로도 CSS 선택자를 쓰는 SVG 최적화가 동작한다', () => {
  const { optimize } = require('svgo');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><style>.a > rect:not(.b){fill:red}</style><g class="a"><rect class="c" width="1" height="1"/></g></svg>';
  const out = optimize(svg, { plugins: ['preset-default', 'inlineStyles'] }).data;
  assert.match(out, /style="fill:red"/);
  assert.doesNotMatch(out, /<style>/);
});
