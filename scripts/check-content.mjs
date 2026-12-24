// 사이트를 만들기 전에 흔한 입력 실수를 찾아 알려줍니다.
//
// 막는 것(오류, 사이트를 갱신하지 않음): 그대로 내보내면 페이지가 깨지거나 빌드가 실패하는 것
//   - 파일 형식 오류, DOI 없음·형식 틀림, 이름·제목·날짜 없음, 달력에 없는 날짜, 없는 이미지 파일,
//     모집 공고의 제목 없음·마감일이 날짜가 아님·목록에 없는 모집 분야
// 알리기만 하는 것(경고, 사이트는 갱신함): 페이지는 만들어지지만 한 번 확인이 필요한 것
//   - 제목이 아직 없는 논문, 같은 DOI의 논문(사이트에는 하나만 나옴), 이메일·링크 모양, 관리 화면에 없는 칸(오타 가능성), 브라우저가 못 보여 줄 수 있는 이미지 형식
// 새 검사를 더할 때: 관리 화면에서 저장할 수 있는 내용을 막게 된다면 오류가 아니라 경고로 둡니다.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { keepContent } from '../src/lib/dev-content.mjs';
import { OPENING_POSITIONS, WEB_IMAGE, doiKey, imageFile, isDoi, parsePublishAt, todayInKorea } from '../src/lib/rules.mjs';
import { addSummary, annotate, cell } from './report.mjs';

const errors = [];
const warnings = [];

// 관리 화면(public/admin/config.yml)에 있는 칸 이름. 내용 파일에 여기 없는 칸이 있으면 오타일 수 있습니다.
const cmsFields = {};
const CMS_CONFIG = 'public/admin/config.yml';
if (fs.existsSync(CMS_CONFIG)) {
  for (const c of parse(fs.readFileSync(CMS_CONFIG, 'utf8'))?.collections ?? []) {
    if (c.folder) cmsFields[c.folder] = (c.fields ?? []).map((f) => f.name);
    for (const f of c.files ?? []) cmsFields[f.file] = (f.fields ?? []).map((x) => x.name);
  }
}
/** 관리 화면에서 뺐지만 예전 파일에 남아 있을 수 있는 칸 (사이트는 쓰지 않음). 구성원·연구 이미지의 옛 "표시 순서" 숫자, 공고의 옛 "지원 방법·연락처" */
const RETIRED_FIELDS = { 'src/content/members': ['order'], 'src/content/research': ['order'], 'src/content/openings': ['apply'] };

function warnUnknownFields(file, data) {
  const known = cmsFields[file] ?? cmsFields[path.dirname(file)];
  if (!known || typeof data !== 'object') return;
  const retired = RETIRED_FIELDS[path.dirname(file)] ?? [];
  for (const k of Object.keys(data)) {
    if (!known.includes(k) && !retired.includes(k)) warnings.push(`${file}: "${k}"는 관리 화면에 없는 칸입니다. 오타가 아닌지 확인해 주세요.`);
  }
}

const looksLikeEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim());
const looksLikeLink = (v) => /^(https?:\/\/|mailto:|\/)\S+$/.test(String(v).trim());

// 같은 폴더를 여러 검사가 읽어도 파일 형식 오류·없는 칸 경고가 한 번만 나오도록, 읽은 결과를 기억해 두고 다시 씁니다.
const loaded = new Map();
function load(dir, exts = /\.ya?ml$/) {
  const key = `${dir}|${exts}`;
  if (!loaded.has(key)) loaded.set(key, readDir(dir, exts));
  return loaded.get(key);
}

function readDir(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => exts.test(f) && keepContent(f)).map((f) => {
    const file = path.join(dir, f);
    try {
      const raw = fs.readFileSync(file, 'utf8');
      // 윈도우에서 만든 파일(줄 끝 CRLF)도 사이트(src/lib/data.ts)처럼 읽습니다.
      const text = f.endsWith('.md') ? (raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '') : raw;
      const data = parse(text) ?? {};
      warnUnknownFields(file, data);
      return { file, data };
    } catch (e) {
      errors.push(`${file}: 파일 형식 오류 — ${e.message.split('\n')[0]}`);
      return { file, data: {} };
    }
  });
}

// 이미지는 src/assets/images/ 에 있습니다("/images/…"로 적음). 그 밖의 주소는 public/ 에서 찾습니다.
const imageExists = (url) =>
  !url || /^https?:/.test(url) || [imageFile(url), path.join('public', decodeURI(url))].some((p) => p && fs.existsSync(p));
// 브라우저가 못 보여 줄 수 있는 형식(예: 아이폰의 HEIC)은 경고합니다.
function warnImageType(file, url) {
  if (url && !/^https?:/.test(url) && !WEB_IMAGE.test(url)) {
    warnings.push(`${file}: 이 이미지 형식은 화면에 안 보일 수 있습니다 (${url}). JPG나 PNG로 바꿔 올려 주세요.`);
  }
}

// 2027-02-31처럼 모양은 맞지만 달력에 없는 날짜는 받지 않습니다(자바스크립트는 3월 3일로 읽어 버립니다).
function isDate(v) {
  if (v instanceof Date) return !Number.isNaN(v.getTime());
  const day = String(v).match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (!day || Number.isNaN(new Date(String(v)).getTime())) return false;
  const d = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === day;
}
const DATE_HELP = '2027-01-31 처럼 적어 주세요.';

// 논문: DOI. 같은 DOI는 관리 화면에서 주소 형태·대소문자만 달리 해 저장할 수 있으므로 경고로 둡니다(사이트에는 하나만 나옴).
const seen = new Map();
for (const { file, data } of load('src/content/publications')) {
  const doi = doiKey(data.doi);
  if (!doi) { errors.push(`${file}: DOI가 비어 있습니다.`); continue; }
  if (!isDoi(doi)) errors.push(`${file}: DOI 형식이 올바르지 않습니다 (${data.doi}). 예: 10.1007/s10877-026-01427-x`);
  if (seen.has(doi)) warnings.push(`같은 DOI(${doi})가 두 번 등록되어 있습니다: ${seen.get(doi)} / ${file}. 사이트에는 하나만 나옵니다. 필요 없는 쪽을 관리 화면에서 삭제해 주세요.`);
  else seen.set(doi, file);
  if (data.date && !isDate(data.date)) errors.push(`${file}: 게재일이 날짜가 아니거나 달력에 없는 날짜입니다 (${data.date}). ${DATE_HELP}`);
  if (!data.title) warnings.push(`${file}: 제목이 아직 없어 Publications 페이지에 나오지 않습니다 (DOI 자동 입력 전이면 정상입니다. 계속 이러면 DOI를 확인하거나 제목을 직접 입력해 주세요).`);
}

// 멤버: 사진 파일
for (const { file, data } of load('src/content/members')) {
  if (!data.name) errors.push(`${file}: 이름이 비어 있습니다.`);
  if (!imageExists(data.photo)) errors.push(`${file}: 사진 파일을 찾을 수 없습니다 (${data.photo}).`);
  warnImageType(file, data.photo);
  if (data.email && !looksLikeEmail(data.email)) warnings.push(`${file}: 이메일 주소 모양이 아닙니다 (${data.email}).`);
  if (data.left != null && data.left !== '' && typeof data.left !== 'boolean') {
    errors.push(`${file}: 퇴사 표시는 true 또는 false 여야 합니다 (${data.left}).`);
  }
}

// 구성원 순서 목록(사이트 설정 → 구성원 순서): 지운 구성원이 남아 있거나 같은 사람이 두 번 있으면 알림 (사이트는 무시하고 그려짐)
{
  const ids = new Set(load('src/content/members').map(({ file }) => path.basename(file).replace(/\.ya?ml$/, '')));
  for (const { file, data } of load('src/content/settings').filter(({ file }) => /(^|\/)team\.ya?ml$/.test(file))) {
    const seen = new Set();
    for (const id of data.order ?? []) {
      if (!ids.has(id)) warnings.push(`${file}: 구성원 순서에 없는 구성원(${id})이 있습니다. 지운 분이면 관리 화면 → 사이트 설정 → 구성원 순서에서 빼 주세요.`);
      if (seen.has(id)) warnings.push(`${file}: 구성원 순서에 같은 분(${id})이 두 번 있습니다. 앞의 자리가 쓰입니다.`);
      seen.add(id);
    }
  }
}

// 연구 이미지
for (const { file, data } of load('src/content/research')) {
  if (!imageExists(data.image)) errors.push(`${file}: 이미지 파일을 찾을 수 없습니다 (${data.image}).`);
  warnImageType(file, data.image);
}

// 연구 이미지 순서 목록(사이트 설정 → 연구 이미지 순서): 지운 이미지가 남아 있거나 같은 이미지가 두 번 있으면 알림 (사이트는 무시하고 그려짐)
{
  const ids = new Set(load('src/content/research').map(({ file }) => path.basename(file).replace(/\.ya?ml$/, '')));
  for (const { file, data } of load('src/content/settings').filter(({ file }) => /(^|\/)research_order\.ya?ml$/.test(file))) {
    const seen = new Set();
    for (const id of data.order ?? []) {
      if (!ids.has(id)) warnings.push(`${file}: 연구 이미지 순서에 없는 이미지(${id})가 있습니다. 지운 이미지면 관리 화면 → 사이트 설정 → 연구 이미지 순서에서 빼 주세요.`);
      if (seen.has(id)) warnings.push(`${file}: 연구 이미지 순서에 같은 이미지(${id})가 두 번 있습니다. 앞의 자리가 쓰입니다.`);
      seen.add(id);
    }
  }
}

// 홈 슬라이드
for (const { file, data } of load('src/content/settings')) {
  for (const s of data.slides ?? []) {
    if (!imageExists(s.image)) errors.push(`${file}: 슬라이드 이미지를 찾을 수 없습니다 (${s.image}).`);
    warnImageType(file, s.image);
  }
  if (data.email && !looksLikeEmail(data.email)) warnings.push(`${file}: 이메일 주소 모양이 아닙니다 (${data.email}).`);
}

// 뉴스
for (const { file, data } of load('src/content/news', /\.md$/)) {
  if (!data.title) errors.push(`${file}: 뉴스 제목이 비어 있습니다.`);
  if (!data.date) errors.push(`${file}: 뉴스 날짜가 비어 있습니다.`);
  else if (!isDate(data.date)) errors.push(`${file}: 뉴스 날짜가 날짜가 아니거나 달력에 없는 날짜입니다 (${data.date}). ${DATE_HELP}`);
  if (data.link && !looksLikeLink(data.link)) warnings.push(`${file}: 관련 링크가 주소 모양이 아닙니다 (${data.link}). https:// 로 시작하는 주소를 넣어 주세요.`);
}

// 모집 공고
for (const { file, data } of load('src/content/openings', /\.md$/)) {
  if (!data.title) errors.push(`${file}: 공고 제목이 비어 있습니다.`);
  if (data.deadline && !isDate(data.deadline)) errors.push(`${file}: 마감일이 날짜가 아니거나 달력에 없는 날짜입니다 (${data.deadline}). ${DATE_HELP}`);
  const publishAt = parsePublishAt(data.publish_at);
  if (publishAt === null) {
    errors.push(`${file}: 게시 시작일이 날짜·시각이 아니거나 달력에 없는 날짜입니다 (${data.publish_at}). 2027-01-05T09:00 처럼 적어 주세요(한국 시간).`);
  } else if (publishAt && data.deadline && isDate(data.deadline) && todayInKorea(publishAt) > String(data.deadline instanceof Date ? data.deadline.toISOString() : data.deadline).slice(0, 10)) {
    warnings.push(`${file}: 게시 시작일(${todayInKorea(publishAt)})이 마감일(${data.deadline})보다 늦어서, 게시되자마자 "마감된 공고"로 나옵니다.`);
  }
  if (data.position && !(data.position in OPENING_POSITIONS)) {
    errors.push(`${file}: 모집 분야가 목록에 없습니다 (${data.position}). ${Object.keys(OPENING_POSITIONS).join(', ')} 중 하나여야 합니다.`);
  }
  if (data.published != null && data.published !== '' && typeof data.published !== 'boolean') {
    errors.push(`${file}: 공개 여부는 true 또는 false 여야 합니다 (${data.published}).`);
  }
}

warnings.forEach((w) => console.warn('⚠', w));
// GitHub Actions에서는 실행 화면의 알림과 요약에도 남깁니다.
warnings.forEach((w) => annotate('warning', '내용 확인 필요', w));
errors.forEach((e) => annotate('error', '입력 내용 오류', e));
if (errors.length || warnings.length) {
  addSummary(
    [
      errors.length ? '### 입력 내용에 문제가 있어 사이트를 갱신하지 않았습니다' : '### 내용 확인이 필요합니다 (사이트는 갱신했습니다)',
      '',
      '| 구분 | 내용 |',
      '|---|---|',
      ...errors.map((e) => `| 오류 | ${cell(e)} |`),
      ...warnings.map((w) => `| 확인 | ${cell(w)} |`),
    ].join('\n'),
  );
}
if (errors.length) {
  console.error('\n입력 내용에 문제가 있어 사이트를 갱신하지 않았습니다. 아래 항목을 고쳐 주세요:\n');
  errors.forEach((e) => console.error('✘', e));
  process.exit(1);
}
console.log('✔ 콘텐츠 검사 통과');
