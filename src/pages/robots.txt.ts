// /robots.txt — 검색 엔진에 sitemap 위치를 알립니다. 주소는 astro.config.mjs의 site를 따릅니다.
import type { APIRoute } from 'astro';
import { robotsTxt } from '../lib/seo.mjs';

export const GET: APIRoute = ({ site }) =>
  new Response(robotsTxt(site!), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
