// 기능: 지금 실제 내용(src/content) — 틀과 빌드 전 검사를 통과하는지
// 경고는 실패로 보지 않습니다. 경고는 "사이트는 만들어지지만 확인이 필요한 것"이라 배포를 막지 않기 때문입니다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { schemas } from '../../src/content.schemas.ts';
import { ROOT, readContent, runNode } from '../helpers.mjs';

test('실제 내용 파일이 모두 틀을 통과한다', () => {
  for (const dir of ['publications', 'news', 'members', 'research', 'openings']) {
    if (!fs.existsSync(path.join(ROOT, 'src/content', dir))) continue; // 모집 공고는 하나도 없을 수 있습니다.
    for (const e of readContent(dir)) {
      const r = schemas[dir].safeParse(e.data);
      assert.ok(r.success, `${e.file}: ${r.error?.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
    }
  }
  for (const e of readContent('settings')) {
    const name = e.file.replace(/^settings\/|\.ya?ml$/g, '');
    assert.ok(schemas[name], `${e.file}에 맞는 틀이 없습니다`);
    assert.ok(schemas[name].safeParse(e.data).success, e.file);
  }
});

test('실제 내용이 빌드 전 검사를 통과한다 (오류 없음)', () => {
  const r = runNode([path.join(ROOT, 'scripts/check-content.mjs')], ROOT);
  assert.equal(r.code, 0, r.err);
});
