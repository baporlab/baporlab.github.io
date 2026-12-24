// 기능: 배포본에서 쓰지 않는 이미지 지우기(scripts/unused-images.mjs) — 쓰는 이미지는 어떤 모양으로 적혀 있어도 남긴다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { removeUnusedImages } from '../scripts/unused-images.mjs';
import { makeSite, removeSite } from './helpers.mjs';

test('쓰지 않는 이미지: 페이지·스타일 어디에도 없는 것만 지우고, 한글 이름과 스타일에서 쓰는 이미지는 남긴다', () => {
  const dir = makeSite({
    'index.html': `<img src="/_astro/${encodeURI('사진')}.AAAAaaa1_x1.webp"><meta content="https://example.org/_astro/logo.BBBBbbb2.jpg">`,
    '_astro/style.CCCCccc3.css': 'body{background:url(/_astro/back.DDDDddd4.svg)}',
    '_astro/사진.AAAAaaa1_x1.webp': '',
    '_astro/사진.AAAAaaa1.jpg': '',
    '_astro/logo.BBBBbbb2.jpg': '',
    '_astro/back.DDDDddd4.svg': '',
    '_astro/gone.EEEE-_e5.JPG': '',
    '_astro/phone.FFFFfff6.HEIC': '',
    '_astro/unlinked.GGGGggg7.js': '',
    '_astro/noshape.png': '',
    // 이름이 .txt로 끝나는 폴더(글자 파일로 잘못 읽으면 빌드가 멈춤)
    'vacancies/notice.txt/index.html': '',
    'images/public.png': '',
  });
  try {
    // 맥은 한글 파일 이름을 풀어서(NFD) 돌려줄 수 있어 모양을 맞춰 비교합니다.
    assert.deepEqual(removeUnusedImages(dir).map((f) => f.normalize('NFC')).sort(), ['gone.EEEE-_e5.JPG', 'phone.FFFFfff6.HEIC', '사진.AAAAaaa1.jpg']);
    const left = fs.readdirSync(path.join(dir, '_astro')).map((f) => f.normalize('NFC')).sort();
    assert.deepEqual(left, ['back.DDDDddd4.svg', 'logo.BBBBbbb2.jpg', 'noshape.png', 'style.CCCCccc3.css', 'unlinked.GGGGggg7.js', '사진.AAAAaaa1_x1.webp']);
    assert.ok(fs.existsSync(path.join(dir, 'images/public.png')), '_astro 밖의 파일은 건드리지 않습니다');
  } finally {
    removeSite(dir);
  }
});

test('쓰지 않는 이미지: 이미지 폴더가 없어도 멈추지 않는다', () => {
  const dir = makeSite({ 'index.html': '' });
  try {
    assert.deepEqual(removeUnusedImages(dir), []);
  } finally {
    removeSite(dir);
  }
});
