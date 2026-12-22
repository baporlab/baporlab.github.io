// Google Analytics(GA4) 설정. 측정 ID는 아래 값 하나만 바꿉니다(README 2-5).
//
// 넣는 곳: 공개 페이지(src/layouts/Base.astro를 쓰는 모든 페이지)의 <head>. src/components/Analytics.astro가 넣습니다.
// 넣지 않는 곳:
//   - 측정 ID가 비었거나 G-로 시작하는 모양이 아닐 때 (아무것도 넣지 않음)
//   - 관리 화면 /admin, 개발용 관리 화면 /admin-dev (Base.astro를 쓰지 않는 별도 화면)
//   - 개발 서버(npm run dev)와 내 컴퓨터의 빌드: 시험용(-dev) 내용이 섞이고 방문 수가 부풀므로,
//     GitHub Actions에서 하는 배포 빌드(GITHUB_ACTIONS=true)에만 넣습니다.
// 개인정보: GA4는 IP 주소를 저장하지 않습니다(따로 익명 설정 불필요). 광고용 Google 신호와 광고 맞춤 설정은 끕니다.

/** 측정 ID. 예: 'G-ABC123XYZ'. 비워 두면 Google Analytics를 쓰지 않습니다. */
export const GA_MEASUREMENT_ID = 'G-JPZLYS0EG0';

export const GA_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/;

/** gtag('config')에 넘기는 값: 광고 신호·광고 맞춤 끔 */
export const GA_CONFIG = Object.freeze({ allow_google_signals: false, allow_ad_personalization_signals: false });

/**
 * 쓰기로 정한 측정 ID. 비었거나 모양이 틀리면 ''.
 * @param {Record<string, string | undefined>} env
 */
function configuredId(env) {
  const id = String(env.GA_MEASUREMENT_ID ?? GA_MEASUREMENT_ID).trim();
  return GA_ID_PATTERN.test(id) ? id : '';
}

/**
 * 페이지 맨 아래(footer)에 방문 통계 안내 문구를 보일지. 측정 ID가 있으면 보이고, 비우면 문구도 함께 사라집니다.
 * 추적 코드와 달리 내 컴퓨터에서도 보입니다(화면을 미리 볼 수 있게).
 * @param {Record<string, string | undefined>} [env]
 */
export const showAnalyticsNotice = (env = globalThis.process?.env ?? {}) => configuredId(env) !== '';

/**
 * 이 빌드에 넣을 측정 ID. 넣지 않으면 ''.
 * 환경값 GA_MEASUREMENT_ID가 있으면 위 값 대신 씁니다(시험용). ANALYTICS=1이면 내 컴퓨터 빌드에도 넣습니다(확인용).
 * @param {{ prod: boolean, env?: Record<string, string | undefined> }} options
 */
export function analyticsId({ prod, env = globalThis.process?.env ?? {} }) {
  const id = configuredId(env);
  if (!prod || !id) return '';
  if (env.GITHUB_ACTIONS !== 'true' && env.ANALYTICS !== '1') return '';
  return id;
}
