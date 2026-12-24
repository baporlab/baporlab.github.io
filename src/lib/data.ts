import { getCollection, getEntry } from 'astro:content';
import { marked } from 'marked';
import { parse as parseYaml } from 'yaml';
import { schemas } from '../content.schemas.ts';
import { keepContent } from './dev-content.mjs';
import { fixCjkStrong, openingSummary, stripTitleHeading } from './openings.mjs';
import { CATEGORY_LABEL, MEMBER_GROUPS, OPENING_POSITIONS, doiUrl, isClosed, isScheduled, parsePublishAt, postedDate, sortMembers, sortResearch, todayInKorea, uniqueByDoi } from './rules.mjs';

export const md = (text?: string) => (text ? (marked.parse(text, { async: false }) as string) : '');
export const mdInline = (text?: string) => (text ? (marked.parseInline(text, { async: false }) as string) : '');

export { CATEGORY_LABEL, MEMBER_GROUPS as GROUPS, doiUrl };

export async function getSettings() {
  const home = (await getEntry('home', 'home'))?.data ?? {};
  const site = (await getEntry('site', 'site'))?.data ?? {};
  return { home, site };
}

export async function getPublications() {
  const all = await getCollection('publications');
  // 같은 DOI가 두 파일에 있어도 한 번만 보입니다(빌드 검사가 경고로 알림).
  // 어느 쪽을 남길지는 파일 이름 순으로 정하고, 남은 것의 순서는 바꾸지 않습니다.
  const kept = new Set(uniqueByDoi([...all].sort((a, b) => a.id.localeCompare(b.id)).map((e) => e.data)));
  return all
    .map((e) => e.data)
    .filter((d) => kept.has(d))
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
}

export type NewsCategory = keyof typeof CATEGORY_LABEL;

export type FeedItem = {
  date: Date;
  title: string;
  link?: string;
  html: string;
  category: NewsCategory;
};

/** 뉴스 = 직접 작성한 뉴스 + "홈 뉴스에 표시"가 켜진 논문 */
export async function getNewsFeed(): Promise<FeedItem[]> {
  const news = await getCollection('news');
  const items: FeedItem[] = news.map((e) => ({
    date: e.data.date,
    title: e.data.title,
    link: e.data.link || undefined,
    html: md(e.body),
    category: e.data.category,
  }));

  for (const p of await getPublications()) {
    if (!p.news || !p.date || !p.title) continue;
    const parts: string[] = [];
    if (p.news_title) parts.push(`“${escapeHtml(p.title)}”`);
    if (p.journal) parts.push(`<span class="journal">${escapeHtml(p.journal)}</span> 게재`);
    items.push({
      date: p.date,
      title: p.news_title || p.title,
      link: doiUrl(p.doi),
      html: parts.length ? `<p>${parts.join(' — ')}</p>` : '',
      category: 'publication',
    });
  }
  return items.sort((a, b) => b.date.getTime() - a.date.getTime());
}

// 모집 공고는 한 건도 없을 때가 흔합니다. 내용 컬렉션은 비어 있으면 빌드할 때마다 경고를 내므로 파일을 직접 읽습니다.
const openingFiles = Object.fromEntries(
  Object.entries(import.meta.glob<string>('/src/content/openings/*.md', { query: '?raw', import: 'default', eager: true })).filter(([file]) => keepContent(file)),
);

export type Opening = {
  id: string;
  title: string;
  position: string;
  /** YYYY-MM-DD. 없으면 상시 모집 */
  deadline?: string;
  /** 게시일 YYYY-MM-DD(한국 날짜): 게시 시작일, 없으면 파일 이름 앞 날짜. 둘 다 없으면 없음 */
  posted?: string;
  /** 목록 카드에 보일 짧은 요약(요약 칸, 없으면 본문 첫 문단) */
  summary: string;
  html: string;
};

/**
 * 공개한 모집 공고를 모집 중 / 마감으로 나눠 돌려줍니다 (빌드하는 날의 한국 날짜 기준).
 * 빌드한 뒤에 마감일이 지난 공고는 페이지의 스크립트가 방문한 날 기준으로 다시 나눕니다(src/pages/vacancies.astro).
 * 게시 시작일이 아직 안 된 공고(예약 게시)는 빼므로 목록·상세·sitemap 어디에도 나오지 않습니다.
 * 시작일이 되면 GitHub Actions 예약 실행(.github/workflows/deploy.yml schedule)이 다시 빌드해 보이게 합니다.
 */
export async function getOpenings(now = new Date()) {
  const today = todayInKorea(now);
  const all: Opening[] = [];
  for (const [file, raw] of Object.entries(openingFiles)) {
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    const front = parseYaml(m?.[1] ?? '') ?? {};
    const parsed = schemas.openings.safeParse(front);
    if (!parsed.success) throw new Error(`${file}: 모집 공고 형식 오류 — ${parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
    const data = parsed.data;
    if (!data.published) continue;
    const publishAt = parsePublishAt(data.publish_at);
    if (isScheduled(publishAt, now)) continue;
    const id = file.split('/').pop()!.replace(/\.md$/, '');
    // 본문 맨 앞에 제목을 다시 적었으면 빼서 제목이 두 번 나오지 않게 합니다.
    const body = stripTitleHeading(m?.[2] ?? '', data.title);
    all.push({
      id,
      title: data.title,
      position: OPENING_POSITIONS[data.position],
      // 적힌 날짜 글자를 그대로 씁니다(시간대가 붙은 값이어도 하루 밀리지 않게).
      deadline: /^\d{4}-\d{2}-\d{2}/.test(String(front.deadline)) ? String(front.deadline).slice(0, 10) : data.deadline?.toISOString().slice(0, 10),
      posted: postedDate(publishAt, id),
      summary: openingSummary(data.summary, body),
      html: md(fixCjkStrong(body)),
    });
  }
  const byTitle = (a: Opening, b: Opening) => a.title.localeCompare(b.title, 'ko');
  // 모집 중: 마감이 가까운 순, 상시 모집은 그 뒤. 마감: 최근에 마감한 순.
  const open = all.filter((o) => !isClosed(o.deadline, today)).sort((a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999') || byTitle(a, b));
  const closed = all.filter((o) => isClosed(o.deadline, today)).sort((a, b) => b.deadline!.localeCompare(a.deadline!) || byTitle(a, b));
  return { open, closed };
}

/**
 * 구성원: 직책 등급 순, 같은 등급 안에서는 사이트 설정 → 구성원 순서(team.yml) 순, 거기 없는 사람은 그 등급 끝.
 * 퇴사로 표시한 사람(left)은 뺍니다. 파일은 남아 있어 표시를 끄면 다시 나옵니다.
 */
export async function getMembers() {
  const all = await getCollection('members', (e) => !e.data.left);
  const order = (await getEntry('team', 'team'))?.data.order ?? [];
  return sortMembers(all.map((e) => ({ ...e.data, id: e.id })), order);
}

/** 연구 이미지: 사이트 설정 → 연구 이미지 순서(research_order.yml) 순, 거기 없는 그림(새로 올린 것)은 맨 끝 */
export async function getResearch() {
  const all = await getCollection('research');
  const order = (await getEntry('research_order', 'research_order'))?.data.order ?? [];
  return sortResearch(all.map((e) => ({ ...e.data, id: e.id })), order);
}

export const fmtDate = (d: Date) =>
  `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
