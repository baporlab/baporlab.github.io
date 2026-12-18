// 내용 파일에 적힌 이미지 주소("/images/team/kim.jpg")를 실제 파일(src/assets/images/…)로 바꿔 줍니다.
// src/assets 아래의 이미지는 Astro가 빌드할 때 화면 크기에 맞는 WebP로 만들어 줍니다(astro:assets).
import type { ImageMetadata } from 'astro';
import { OPTIMIZABLE_IMAGE, imageFile } from './rules.mjs';

export { usableWidths } from './rules.mjs';

// 폴더 안의 모든 파일. 관리 화면으로 새로 올린 파일도 다음 빌드 때 여기에 저절로 잡힙니다.
// import.meta.glob에는 글자 그대로 적어야 해서 확장자 목록을 두 번 씁니다. 두 목록은 같아야 합니다.
const optimizable = import.meta.glob<ImageMetadata>(
  '/src/assets/images/**/*.{jpg,jpeg,png,webp,avif,gif,tif,tiff,JPG,JPEG,PNG,WEBP,AVIF,GIF,TIF,TIFF}',
  { import: 'default' },
);
// 그 밖의 형식만 그대로 내보냅니다. (위 형식까지 넣으면 큰 원본이 전부 사이트에 실립니다.)
const asIs = import.meta.glob<string>(
  ['/src/assets/images/**/*', '!/src/assets/images/**/*.{jpg,jpeg,png,webp,avif,gif,tif,tiff,JPG,JPEG,PNG,WEBP,AVIF,GIF,TIF,TIFF}'],
  { query: '?url', import: 'default' },
);

export type SiteImage =
  | { kind: 'optimized'; meta: ImageMetadata } // 작게 만들 수 있는 이미지
  | { kind: 'plain'; url: string }; // 그대로 내보내는 이미지 (svg, 외부 주소 등)

export async function siteImage(src?: string): Promise<SiteImage | undefined> {
  if (!src) return undefined;
  const file = imageFile(src);
  const key = file && `/${file}`;
  if (key && OPTIMIZABLE_IMAGE.test(key) && optimizable[key]) {
    const meta = await optimizable[key]();
    if (typeof meta === 'object' && meta.width) return { kind: 'optimized', meta };
  }
  if (key && asIs[key]) return { kind: 'plain', url: await asIs[key]() };
  return { kind: 'plain', url: src };
}
