// 배포본(dist)에서 아무 데도 쓰지 않는 이미지 파일을 지웁니다. 빌드가 끝난 뒤 astro.config.mjs가 실행합니다.
//
// 빌드는 src/assets/images/의 이미지 가운데 페이지가 쓰지 않은 것의 원본도 dist/_astro/에 함께 내보냅니다.
// 그대로 두면 퇴사로 표시해 화면에서 뺀 구성원의 사진 원본이 사이트 주소에 남으므로 여기서 지웁니다.
// 저장소의 원본(src/assets/images/)은 건드리지 않습니다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 이미지 주소가 적힐 수 있는 파일. dist/_astro/에서 이 밖의 파일은 모두 이미지로 봅니다(HEIC처럼 드문 형식도 빠뜨리지 않게).
const TEXT = /\.(html|css|js|mjs|json|xml|txt|webmanifest)$/i;
// 빌드가 만든 이름의 뒷부분: "이름.해시.jpg", "이름.해시_변환.webp"의 ".해시….확장자".
// 이름에는 한글이 있어 페이지에 여러 모양(%EC…)으로 적힐 수 있으므로, 늘 같은 글자인 뒷부분으로 찾습니다.
const BUILT_TAIL = /\.[\w-]{8,}\.\w+$/;

/**
 * 어느 페이지·스타일·스크립트에도 적히지 않은 이미지를 지우고, 지운 파일 이름을 돌려줍니다.
 * 이름 모양을 알아볼 수 없는 파일은 남깁니다.
 * @param {string} dist 배포본 폴더
 * @param {string} [assets] 빌드가 만든 파일을 모아 두는 폴더 이름
 */
export function removeUnusedImages(dist, assets = '_astro') {
  const dir = path.join(dist, assets);
  if (!fs.existsSync(dir)) return [];
  const text = fs
    .readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .filter((f) => TEXT.test(f) && fs.statSync(path.join(dist, f)).isFile())
    .map((f) => fs.readFileSync(path.join(dist, f), 'utf8'))
    .join('\n');
  const unused = fs.readdirSync(dir).filter((f) => {
    const tail = !TEXT.test(f) && f.match(BUILT_TAIL)?.[0];
    return tail && !text.includes(tail);
  });
  for (const f of unused) fs.rmSync(path.join(dir, f));
  return unused;
}

/** Astro에 붙이는 부분. 빌드가 끝난 뒤 한 번 실행됩니다. */
export default function unusedImages() {
  return {
    name: 'baporlab-unused-images',
    hooks: {
      /** @param {{ dir: URL, logger: { info: (message: string) => void } }} options */
      'astro:build:done': ({ dir, logger }) => {
        const removed = removeUnusedImages(fileURLToPath(dir));
        if (removed.length) logger.info(`쓰지 않는 이미지 ${removed.length}개를 배포본에서 뺐습니다.`);
      },
    },
  };
}
