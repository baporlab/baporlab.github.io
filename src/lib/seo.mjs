// 검색 엔진과 공유 미리보기(카카오톡·슬랙 등)에 쓰는 정보를 만드는 곳입니다.
// 페이지 설명 문구, sitemap·robots.txt 내용, 구조화 데이터(JSON-LD), 언어 표시가 모두 여기 있습니다.
// 눈에 보이는 화면은 바꾸지 않습니다. 사이트에 이미 있는 내용만 쓰고, 빈 값은 넣지 않습니다.
/* global URL */
import { CATEGORY_LABEL, DEFAULT_CATEGORY, MEMBER_GROUPS, doiUrl } from './rules.mjs';

// ───────── 언어 ─────────

/** 사이트의 기본 언어. 소개 글·소식·모집 공고·안내 문구가 한국어라 한국어로 둡니다. */
export const SITE_LANG = 'ko';
/** 공유 미리보기에 알리는 언어·지역 */
export const OG_LOCALE = 'ko_KR';

/**
 * 한글이 없고 영어로만 된 글이면 'en'을 돌려줍니다(그 요소에 lang="en"을 붙임).
 * 한글이 섞여 있거나 글자가 없으면 undefined(페이지의 기본 언어 한국어를 따름).
 * 내용은 관리 화면에서 바뀌므로, 고정해 두지 않고 실제 글자를 보고 정합니다.
 * @param {...(string | undefined | null)} texts
 * @returns {'en' | undefined}
 */
export function langOf(...texts) {
  const text = plainText(texts.filter(Boolean).join(' '));
  if (/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/.test(text)) return undefined;
  return /[A-Za-z]{2}/.test(text) ? 'en' : undefined;
}

// ───────── 제목과 설명 ─────────

/** 사이트 설정의 이름이 비었을 때 쓰는 이름 */
export const DEFAULT_SITE_NAME = 'BAPOR Lab';
/** 설명이 비었을 때 쓰는 문구 */
export const DEFAULT_DESCRIPTION = 'Biosignal Analysis & Perioperative Outcome Research Laboratory';
/** 검색 결과에서 잘리지 않는 설명 길이(글자 수) */
export const DESCRIPTION_MAX = 160;

/** 마크다운·HTML 꾸밈을 걷어 내고 한 줄 글자로 만듭니다. */
export function plainText(text) {
  return String(text ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/(\*\*|__|\*|_|`|~~)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 글을 설명 길이에 맞춥니다. 길면 문장 단위로 앞에서부터 담고, 첫 문장부터 넘치면 낱말 단위로 자르고 …를 붙입니다.
 * @param {string | undefined} text
 */
export function summarize(text, max = DESCRIPTION_MAX) {
  const plain = plainText(text);
  if (plain.length <= max) return plain;
  let out = '';
  // 마침표·물음표·느낌표 뒤의 빈칸에서만 나눕니다(1.5 같은 숫자 속의 점에서는 나누지 않음).
  for (const sentence of plain.split(/(?<=[.!?])\s+/)) {
    const next = out ? `${out} ${sentence}` : sentence;
    if (next.length > max) break;
    out = next;
  }
  if (out) return out;
  const cut = plain.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > max / 2 ? cut.lastIndexOf(' ') : cut.length).trim()}…`;
}

/** 이름을 쉼표로 이어 max 글자 안에 담습니다. 다 못 담으면 " 등"을 붙입니다. */
function listWithin(names, max) {
  let out = '';
  for (const [i, name] of names.entries()) {
    const next = out ? `${out}, ${name}` : name;
    // 뒤에 이름이 더 남아 있으면 " 등"이 들어갈 자리를 남깁니다.
    const room = i === names.length - 1 ? max : max - 2;
    if (next.length > room) return out ? `${out} 등` : '';
    out = next;
  }
  return out;
}

/** 구성원 구분을 설명 문구에 적을 때의 한국어 이름 */
export const GROUP_KO = { professor: '교수', researcher: '연구원', staff: '스태프', alumni: '졸업생' };

/**
 * 페이지별 설명. 문구를 바꾸려면 여기만 고치면 됩니다.
 * 사이트에 이미 있는 내용(소개 글, 구성원 구분, 연구 그림 제목, 논문 수, 뉴스 분류)만 쓰고, 관리 화면에서 내용이 바뀌면 함께 바뀝니다.
 */
export const describe = {
  /** 홈: 소개 글의 앞 문장. 소개 글이 비면 큰 제목, 그것도 비면 기본 문구 */
  home: ({ intro, headline } = {}) => summarize(intro) || summarize(headline) || DEFAULT_DESCRIPTION,

  /** @param {string} name @param {string[]} groups 구성원이 한 명이라도 있는 구분(professor 등) */
  team(name, groups = []) {
    const kinds = MEMBER_GROUPS.filter((g) => groups.includes(g.key)).map((g) => GROUP_KO[g.key] ?? g.label);
    return kinds.length ? `${name}에서 함께 연구하는 구성원(${kinds.join(', ')})을 소개합니다.` : `${name}의 구성원을 소개합니다.`;
  },

  /** @param {string} name @param {string[]} titles 연구 그림 제목 */
  research(name, titles = []) {
    const head = `${name}의 연구 주제를 그림으로 소개합니다.`;
    const list = listWithin(titles.map((t) => plainText(t)).filter(Boolean), DESCRIPTION_MAX - head.length - 1);
    return list ? `${head} ${list}` : head;
  },

  /** @param {string} name @param {number[]} years 화면에 보이는 논문들의 발표 연도(모르면 0) */
  publications(name, years = []) {
    if (years.length === 0) return `${name}에서 발표한 논문 목록입니다.`;
    const known = years.filter(Boolean);
    const span = known.length ? `(${Math.min(...known)}${Math.min(...known) === Math.max(...known) ? '' : `–${Math.max(...known)}`}년)` : '';
    return `${name}에서 발표한 논문 ${years.length}편${span}의 제목, 저자, 학술지, DOI를 연도별로 볼 수 있습니다.`;
  },

  news(name) {
    const kinds = Object.entries(CATEGORY_LABEL).filter(([key]) => key !== DEFAULT_CATEGORY).map(([, label]) => label);
    return `${name}의 ${kinds.join(', ')} 소식을 연도별로 모았습니다.`;
  },

  vacancies: (name) => `${name}의 모집 공고와 지원 방법, 문의 연락처를 안내합니다.`,
};

// ───────── sitemap과 robots.txt ─────────

/** sitemap에 넣지 않는 페이지(검색에 나오면 안 되는 오류 페이지). 이 페이지들에는 noindex도 붙입니다. */
export const NOINDEX_PAGES = ['/404/', '/500/'];

/**
 * src/pages 안의 페이지 파일 목록('./team.astro' 등)을 사이트 주소('/team/')로 바꿉니다.
 * 오류 페이지, 밑줄로 시작하는 파일, 주소가 내용에 따라 정해지는 파일([..])은 뺍니다.
 * @param {string[]} files
 */
export function pagePaths(files) {
  return files
    .map((f) => f.replace(/^\.\//, '').replace(/\.astro$/, ''))
    .filter((f) => !f.split('/').some((part) => part.startsWith('_') || part.includes('[')))
    .map((f) => `/${f}/`.replace(/\/index\/$/, '/'))
    .filter((p) => !NOINDEX_PAGES.includes(p))
    .sort((a, b) => a.localeCompare(b));
}

const xmlEscape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

/** @param {string[]} paths @param {string | URL} site 사이트 주소(https://…) */
export function sitemapXml(paths, site) {
  const urls = paths.map((p) => `  <url><loc>${xmlEscape(new URL(p, site).href)}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export const SITEMAP_PATH = '/sitemap.xml';

/**
 * 모든 검색 엔진에 사이트 전체를 열어 두고 sitemap 위치를 알립니다.
 * 관리 화면(/admin/)은 여기서 막지 않습니다. 막으면 검색 엔진이 그 페이지의 noindex 표시를 읽지 못해 오히려 주소가 검색에 남을 수 있습니다.
 * @param {string | URL} site
 */
export function robotsTxt(site) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${new URL(SITEMAP_PATH, site).href}\n`;
}

// ───────── 구조화 데이터 (JSON-LD, schema.org) ─────────

/** 빈 값(없음, 빈 글자, 빈 목록, 속이 빈 묶음)을 모두 걷어 냅니다. 종류(@type)만 남은 묶음도 뺍니다. */
export function prune(value) {
  if (Array.isArray(value)) {
    const list = value.map(prune).filter((v) => v !== undefined);
    return list.length ? list : undefined;
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const p = prune(v);
      if (p !== undefined) out[k] = p;
    }
    return Object.keys(out).some((k) => !k.startsWith('@')) ? out : undefined;
  }
  if (typeof value === 'string') return value.trim() ? value.trim() : undefined;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  return value ?? undefined;
}

/** <script type="application/ld+json"> 안에 넣을 글자. 내용에 "</script>"가 있어도 태그가 끊기지 않게 < 를 바꿔 적습니다. */
export function ldJson(data) {
  const clean = prune(data);
  return clean === undefined ? '' : JSON.stringify({ '@context': 'https://schema.org', ...clean }).replace(/</g, '\\u003c');
}

/**
 * 연구실(기관) 정보. 홈에 싣습니다.
 * @param {{ site: string | URL, name?: string, description?: string, email?: string, address?: string, logo?: string }} info
 */
export function organizationLd({ site, name, description, email, address, logo }) {
  const home = new URL('/', site).href;
  return { '@type': 'ResearchOrganization', '@id': `${home}#organization`, name, url: home, description, logo, email, address };
}

/** 사이트 이름(검색 결과에 보이는 이름). 홈에 싣습니다. */
export function websiteLd({ site, name }) {
  const home = new URL('/', site).href;
  return { '@type': 'WebSite', '@id': `${home}#website`, name, url: home, inLanguage: SITE_LANG };
}

/**
 * 논문 목록. Publications 페이지에 싣습니다. 화면에 보이는 논문만, 이미 있는 값(제목·저자·학술지·연도·DOI)만 넣습니다.
 * @param {{ url: string, name?: string, pubs: { title?: string, authors?: string[], journal?: string, date?: Date, doi: string }[] }} info
 */
export function publicationsLd({ url, name, pubs }) {
  return {
    '@type': 'CollectionPage',
    '@id': url,
    url,
    name,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: pubs.length,
      itemListElement: pubs.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'ScholarlyArticle',
          name: p.title,
          author: (p.authors ?? []).map((a) => ({ '@type': 'Person', name: a })),
          isPartOf: { '@type': 'Periodical', name: p.journal },
          datePublished: p.date ? String(p.date.getUTCFullYear()) : undefined,
          identifier: { '@type': 'PropertyValue', propertyID: 'DOI', value: p.doi },
          sameAs: p.doi ? doiUrl(p.doi) : undefined,
        },
      })),
    },
  };
}
