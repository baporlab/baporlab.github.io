// /sitemap.xml — 검색 엔진에 알려 주는 페이지 목록입니다.
// src/pages 안의 페이지 파일에서 저절로 만들어지므로, 페이지를 더하면 함께 늘어납니다.
// 관리 화면(/admin/)은 페이지 파일이 아니라서 들어가지 않고, 오류 페이지(404)는 뺍니다.
// 공고 상세 페이지(/vacancies/<id>/)처럼 내용으로 만드는 페이지는 파일 목록에 없으므로 따로 더합니다.
import type { APIRoute } from 'astro';
import { getOpenings } from '../lib/data';
import { pagePaths, sitemapXml } from '../lib/seo.mjs';

const pages = pagePaths(Object.keys(import.meta.glob('./**/*.astro')));

export const GET: APIRoute = async ({ site }) => {
  const { open, closed } = await getOpenings();
  const openings = [...open, ...closed].map((o) => `/vacancies/${o.id}/`);
  const all = [...pages, ...openings].sort((a, b) => a.localeCompare(b));
  return new Response(sitemapXml(all, site!), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
