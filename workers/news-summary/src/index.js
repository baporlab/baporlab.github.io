// Cloudflare Worker 진입점: 관리 화면의 [링크로 채우기] 버튼이 부르는 요약 서버입니다.
// 하는 일은 summary.js에 있고, 여기서는 설정값과 Claude 클라이언트만 이어 줍니다.
// 배포·키 넣는 법: 저장소 README "3-5. 기능별 설명"의 "뉴스 링크 요약" 참고(npx wrangler deploy, npx wrangler secret put ANTHROPIC_API_KEY).
import Anthropic from '@anthropic-ai/sdk';
import { handleRequest, parseOrigins } from './summary.js';

export default {
  /**
   * @param {Request} request
   * @param {{ ANTHROPIC_API_KEY: string, ALLOWED_ORIGINS: string, REPO: string, RATE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> } }} env
   */
  async fetch(request, env) {
    // 요약 한 번은 짧아서 기다리는 시간을 줄이려고 재시도는 한 번만 합니다.
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60_000 });
    return handleRequest(request, {
      allowedOrigins: parseOrigins(env.ALLOWED_ORIGINS),
      repo: env.REPO,
      createMessage: (body) => client.messages.create(body),
      log: (msg) => console.warn(msg),
      // wrangler.jsonc의 ratelimits(1분에 10번). 없으면(예: 오래된 wrangler dev) 제한하지 않습니다.
      limit: async (key) => (env.RATE_LIMITER ? (await env.RATE_LIMITER.limit({ key })).success : true),
    });
  },
};
