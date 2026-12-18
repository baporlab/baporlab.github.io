// /sitemap.xml — 검색 엔진에 알려 주는 페이지 목록입니다.
// src/pages 안의 페이지 파일에서 저절로 만들어지므로, 페이지를 더하면 함께 늘어납니다.
// 관리 화면(/admin/)은 페이지 파일이 아니라서 들어가지 않고, 오류 페이지(404)는 뺍니다.
import type { APIRoute } from 'astro';
import { pagePaths, sitemapXml } from '../lib/seo.mjs';

const pages = pagePaths(Object.keys(import.meta.glob('./**/*.astro')));

export const GET: APIRoute = ({ site }) =>
  new Response(sitemapXml(pages, site!), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
