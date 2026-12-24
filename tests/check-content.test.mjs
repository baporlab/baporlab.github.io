import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import fs from 'node:fs';
import { ROOT, makeSite, removeSite, runNode } from './helpers.mjs';

const SCRIPT = path.join(ROOT, 'scripts/check-content.mjs');

// 문제가 없는 가장 작은 사이트 내용. 각 테스트가 여기에 한 가지만 바꿔 넣는다.
const GOOD = {
  'src/content/publications/a.yml': 'doi: 10.1234/a\ntitle: A\n',
  'src/content/members/kim.yml': 'name: 김\ngroup: researcher\nphoto: /images/team/kim.jpg\n',
  'src/content/research/r.yml': 'title: R\nimage: /images/research/r.png\n',
  'src/content/settings/home.yml': 'slides:\n  - image: /images/slider/s.png\n',
  'src/content/news/2026-01-01.md': '---\ntitle: 소식\ndate: 2026-01-01\n---\n\n본문\n',
  'src/assets/images/team/kim.jpg': '',
  'src/assets/images/research/r.png': '',
  'src/assets/images/slider/s.png': '',
};

/** GOOD에 changes를 덮어쓴 가짜 사이트에서 검사를 돌립니다. actions: true면 GitHub Actions 안인 것처럼 돌립니다. */
function check(changes = {}, { actions = false } = {}) {
  const files = { ...GOOD, ...changes };
  for (const [k, v] of Object.entries(files)) if (v === null) delete files[k];
  const dir = makeSite(files);
  try {
    const summaryFile = path.join(dir, 'summary.md');
    const r = runNode([SCRIPT], dir, actions ? { GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: summaryFile } : undefined);
    return { ...r, summary: fs.existsSync(summaryFile) ? fs.readFileSync(summaryFile, 'utf8') : '' };
  } finally {
    removeSite(dir);
  }
}

test('문제가 없으면 통과한다', () => {
  const r = check();
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /콘텐츠 검사 통과/);
});

test('같은 DOI가 두 번 있으면 경고만 하고 사이트는 갱신한다 (주소 형태와 대소문자가 달라도 알아봄)', () => {
  // 관리 화면은 글자가 똑같은 DOI만 막으므로, 형태만 다른 중복 때문에 다른 내용까지 막히지 않게 합니다.
  const r = check({ 'src/content/publications/b.yml': 'doi: https://doi.org/10.1234/A\ntitle: B\n' });
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /같은 DOI\(10\.1234\/a\)가 두 번 등록.*사이트에는 하나만 나옵니다/);
});

test('DOI가 비었거나 형식이 틀리면 막는다', () => {
  assert.match(check({ 'src/content/publications/a.yml': 'title: A\n' }).err, /DOI가 비어 있습니다/);
  const r = check({ 'src/content/publications/a.yml': 'doi: abc/def\ntitle: A\n' });
  assert.equal(r.code, 1);
  assert.match(r.err, /DOI 형식이 올바르지 않습니다/);
});

test('제목이 아직 없는 논문은 경고만 하고 통과한다', () => {
  const r = check({ 'src/content/publications/a.yml': 'doi: 10.1234/a\n' });
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /제목이 아직 없어 Publications 페이지에 나오지 않습니다/);
});

test('구성원 이름이 없거나 사진 파일이 없으면 막는다', () => {
  assert.match(check({ 'src/content/members/kim.yml': 'group: researcher\n' }).err, /이름이 비어 있습니다/);
  const r = check({ 'src/assets/images/team/kim.jpg': null });
  assert.equal(r.code, 1);
  assert.match(r.err, /사진 파일을 찾을 수 없습니다/);
});

test('구성원 퇴사 표시가 true·false가 아니면 막고, 비워 두면 통과한다', () => {
  const left = (value) => check({ 'src/content/members/kim.yml': `name: 김\ngroup: researcher\nleft: ${value}\n` });
  assert.match(left('"true"').err, /퇴사 표시는 true 또는 false/);
  for (const ok of ['true', 'false', "''", '']) assert.equal(left(ok).code, 0, ok);
});

test('사진이 없는 구성원과 외부 주소 사진은 통과한다', () => {
  assert.equal(check({ 'src/content/members/kim.yml': 'name: 김\ngroup: researcher\n' }).code, 0);
  assert.equal(check({ 'src/content/members/kim.yml': 'name: 김\nphoto: https://example.org/kim.jpg\n' }).code, 0);
});

test('연구 이미지나 슬라이드 이미지 파일이 없으면 막는다', () => {
  assert.match(check({ 'src/assets/images/research/r.png': null }).err, /이미지 파일을 찾을 수 없습니다/);
  assert.match(check({ 'src/assets/images/slider/s.png': null }).err, /슬라이드 이미지를 찾을 수 없습니다/);
});

test('뉴스 제목이나 날짜가 없으면 막는다', () => {
  assert.match(check({ 'src/content/news/2026-01-01.md': '---\ndate: 2026-01-01\n---\n' }).err, /뉴스 제목이 비어 있습니다/);
  const r = check({ 'src/content/news/2026-01-01.md': '---\ntitle: 소식\n---\n' });
  assert.equal(r.code, 1);
  assert.match(r.err, /뉴스 날짜가 비어 있습니다/);
});

test('yml 문법이 깨지면 파일 형식 오류로 막는다', () => {
  const r = check({ 'src/content/members/kim.yml': 'name: "김\n' });
  assert.equal(r.code, 1);
  assert.match(r.err, /파일 형식 오류/);
});

// ───────── 경고만 하는 것 (사이트 갱신은 막지 않음) ─────────

const CMS = `collections:
  - name: members
    folder: src/content/members
    fields: [{ name: name }, { name: group }, { name: photo }, { name: email }]
  - name: settings
    files:
      - name: site
        file: src/content/settings/site.yml
        fields: [{ name: name }, { name: email }]
`;

test('이메일이 주소 모양이 아니면 경고만 하고 통과한다', () => {
  const r = check({ 'src/content/members/kim.yml': 'name: 김\ngroup: researcher\nemail: kim-at-example\n' });
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /이메일 주소 모양이 아닙니다/);
  assert.doesNotMatch(check({ 'src/content/members/kim.yml': 'name: 김\nemail: kim@example.org\n' }).err, /이메일/);
});

test('뉴스 링크가 주소 모양이 아니면 경고만 하고 통과한다', () => {
  const r = check({ 'src/content/news/2026-01-01.md': '---\ntitle: 소식\ndate: 2026-01-01\nlink: www.example.org\n---\n' });
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /관련 링크가 주소 모양이 아닙니다/);
  const ok = check({ 'src/content/news/2026-01-01.md': '---\ntitle: 소식\ndate: 2026-01-01\nlink: https://example.org/a\n---\n' });
  assert.doesNotMatch(ok.err, /관련 링크/);
});

test('관리 화면에 없는 칸이 있으면 오타일 수 있다고 경고만 하고 통과한다', () => {
  const r = check({
    'public/admin/config.yml': CMS,
    'src/content/members/kim.yml': 'name: 김\ngroup: researcher\nemial: kim@example.org\n',
    'src/content/settings/site.yml': 'name: 연구실\nadress: 서울\n',
  });
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /members\/kim\.yml: "emial"는 관리 화면에 없는 칸/);
  assert.match(r.err, /settings\/site\.yml: "adress"는 관리 화면에 없는 칸/);
  assert.doesNotMatch(r.err, /"name"/);
});

// ───────── 모집 공고 ─────────

const opening = (front) => ({ 'src/content/openings/a.md': `---\n${front}\n---\n\n내용\n` });

test('모집 공고: 제목만 있어도 통과하고, 마감일·지원 방법을 빈 글자로 저장해도 통과한다', () => {
  assert.equal(check(opening('title: 공고')).code, 0);
  const r = check(opening("title: 공고\nposition: intern\ndeadline: ''\napply: ''\npublished: false"));
  assert.equal(r.code, 0, r.err);
  assert.equal(r.err, '');
});

test('모집 공고: 제목이 없으면 막는다', () => {
  const r = check(opening('position: intern'));
  assert.equal(r.code, 1);
  assert.match(r.err, /openings\/a\.md: 공고 제목이 비어 있습니다/);
});

test('모집 공고: 마감일이 날짜가 아니거나 분야가 목록에 없으면 막는다', () => {
  const r = check(opening('title: 공고\ndeadline: 다음 달 말\nposition: professor'));
  assert.equal(r.code, 1);
  assert.match(r.err, /마감일이 날짜가 아니거나 달력에 없는 날짜입니다 \(다음 달 말\)/);
  assert.match(r.err, /모집 분야가 목록에 없습니다 \(professor\)/);
});

test('모집 공고: 달력에 없는 마감일(2월 31일 등)은 막고, 있는 날짜는 받는다', () => {
  for (const bad of ['2027-02-31', '2027-13-01', '2027-04-31']) {
    const r = check(opening(`title: 공고\ndeadline: ${bad}`));
    assert.equal(r.code, 1, bad);
    assert.match(r.err, /달력에 없는 날짜/);
  }
  for (const good of ['2027-02-28', '2028-02-29', '2027-12-31', "'2027-01-31T00:00:00+09:00'"]) {
    const r = check(opening(`title: 공고\ndeadline: ${good}`));
    assert.equal(r.code, 0, `${good}: ${r.err}`);
  }
});

test('모집 공고: 게시 시작일은 비우거나 날짜·시각(시간대 있어도 됨)이면 통과하고, 모양이 틀리면 막는다', () => {
  for (const v of ["''", '2027-01-05T09:00+09:00', '2027-01-05T09:00', "'2027-01-05 09:00'", '2027-01-05']) {
    const r = check(opening(`title: 공고\npublish_at: ${v}`));
    assert.equal(r.code, 0, `${v}: ${r.err}`);
    assert.doesNotMatch(r.err, /게시 시작일/, v);
  }
  for (const v of ['다음 주', '2027-02-30T09:00', '2027-01-05T25:00']) {
    const r = check(opening(`title: 공고\npublish_at: '${v}'`));
    assert.notEqual(r.code, 0, v);
    assert.match(r.err, /게시 시작일이 날짜·시각이 아니거나/, v);
  }
});

test('모집 공고: 게시 시작일이 마감일보다 늦으면 경고한다(게시되자마자 마감으로 나옴)', () => {
  const r = check(opening('title: 공고\ndeadline: 2027-01-31\npublish_at: 2027-02-01T09:00+09:00'));
  assert.equal(r.code, 0);
  assert.match(r.err, /게시 시작일\(2027-02-01\)이 마감일\(2027-01-31\)보다 늦어서/);
  assert.doesNotMatch(check(opening('title: 공고\ndeadline: 2027-01-31\npublish_at: 2027-01-31T23:00+09:00')).err, /보다 늦어서/, '마감일 당일 게시는 괜찮음');
});

test('모집 공고: 관리 화면에 없는 칸은 경고만 한다', () => {
  const config = 'collections:\n  - name: openings\n    folder: src/content/openings\n    fields: [{ name: title }, { name: deadline }, { name: body }]\n';
  const r = check({ 'public/admin/config.yml': config, ...opening('title: 공고\ndeadine: 2027-01-31') });
  assert.equal(r.code, 0);
  assert.match(r.err, /"deadine"는 관리 화면에 없는 칸입니다/);
});

// ───────── GitHub Actions 실행 화면에 드러내기 ─────────

test('Actions: 제목 없는 논문은 노란 알림과 요약에 남고 배포는 막지 않는다', () => {
  const r = check({ 'src/content/publications/a.yml': 'doi: 10.1234/a\n' }, { actions: true });
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /^::warning title=내용 확인 필요::.*제목이 아직 없어/m);
  assert.match(r.summary, /내용 확인이 필요합니다 \(사이트는 갱신했습니다\)/);
  assert.match(r.summary, /\| 확인 \| .*publications\/a\.yml/);
});

test('Actions: 오류는 빨간 알림과 요약에 남고 배포를 막는다', () => {
  const r = check({ 'src/assets/images/team/kim.jpg': null }, { actions: true });
  assert.equal(r.code, 1);
  assert.match(r.out, /^::error title=입력 내용 오류::.*사진 파일을 찾을 수 없습니다/m);
  assert.match(r.summary, /사이트를 갱신하지 않았습니다/);
});

test('Actions: 문제가 없으면 알림도 요약도 남기지 않는다', () => {
  const r = check({}, { actions: true });
  assert.equal(r.code, 0, r.err);
  assert.doesNotMatch(r.out, /::(warning|error)/);
  assert.equal(r.summary, '');
});

test('로컬 실행에서는 알림 문법(::warning)을 찍지 않는다', () => {
  const r = check({ 'src/content/publications/a.yml': 'doi: 10.1234/a\n' });
  assert.doesNotMatch(r.out, /::warning/);
});

// ───────── 이미지 위치와 형식 ─────────

test('이미지: 예전 위치(public/)에 있는 파일과 외부 주소도 찾은 것으로 본다', () => {
  const r = check({ 'src/assets/images/team/kim.jpg': null, 'public/images/team/kim.jpg': '' });
  assert.equal(r.code, 0, r.err);
});

test('이미지: 브라우저가 못 보여 줄 수 있는 형식(HEIC 등)은 경고만 하고 통과한다', () => {
  const r = check({
    'src/content/members/kim.yml': 'name: 김\ngroup: researcher\nphoto: /images/team/IMG_0001.HEIC\n',
    'src/assets/images/team/IMG_0001.HEIC': '',
  });
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /이 이미지 형식은 화면에 안 보일 수 있습니다/);
  assert.doesNotMatch(check().err, /이미지 형식/);
});

test('날짜: 달력에 없는 뉴스 날짜·논문 게재일은 막고, 있는 날짜와 시간까지 적은 날짜는 받는다', () => {
  const bad = check({
    'src/content/news/2026-01-01.md': '---\ntitle: 소식\ndate: 2026-02-31\n---\n',
    'src/content/publications/a.yml': 'doi: 10.1234/a\ntitle: A\ndate: 2026-13-01\n',
  });
  assert.equal(bad.code, 1);
  assert.match(bad.err, /2026-01-01\.md: 뉴스 날짜가 .*달력에 없는 날짜입니다 \(2026-02-31\)/);
  assert.match(bad.err, /a\.yml: 게재일이 .*달력에 없는 날짜입니다 \(2026-13-01\)/);
  const good = check({
    'src/content/news/2026-01-01.md': '---\ntitle: 소식\ndate: 2024-02-29T09:00:00.000Z\n---\n',
    'src/content/publications/a.yml': 'doi: 10.1234/a\ntitle: A\ndate: 2026-03-09\n',
  });
  assert.equal(good.code, 0, good.err);
});

test('연구 이미지 순서: 지운 이미지나 같은 이미지가 두 번 있으면 경고만 하고 통과한다', () => {
  const ok = check({ 'src/content/settings/research_order.yml': 'order:\n  - r\n' });
  assert.equal(ok.code, 0, ok.err);
  assert.doesNotMatch(ok.err, /연구 이미지 순서/);
  const r = check({ 'src/content/settings/research_order.yml': 'order:\n  - gone\n  - r\n  - r\n' });
  assert.equal(r.code, 0, r.err);
  assert.match(r.err, /research_order\.yml: 연구 이미지 순서에 없는 이미지\(gone\)가 있습니다/);
  assert.match(r.err, /research_order\.yml: 연구 이미지 순서에 같은 이미지\(r\)가 두 번 있습니다/);
});

test('같은 폴더를 여러 검사가 읽어도 파일 형식 오류는 한 번만 알린다', () => {
  const r = check({ 'src/content/settings/team.yml': 'order: [\n' });
  assert.equal(r.code, 1);
  assert.equal(r.err.match(/team\.yml: 파일 형식 오류/g)?.length, 1, r.err);
});

test('윈도우 줄 끝(CRLF)으로 저장한 뉴스·공고도 제대로 읽는다', () => {
  const crlf = (s) => s.replace(/\n/g, '\r\n');
  const r = check({
    'src/content/news/2026-01-01.md': crlf('---\ntitle: 소식\ndate: 2026-01-01\n---\n\n본문\n'),
    'src/content/openings/o.md': crlf('---\ntitle: 모집\ndeadline: 2026-02-30\n---\n'),
  });
  assert.doesNotMatch(r.err, /뉴스 제목이 비어 있습니다|뉴스 날짜가 비어 있습니다|공고 제목이 비어 있습니다/);
  assert.match(r.err, /o\.md: 마감일이 .*\(2026-02-30\)/, '앞부분을 읽어야 마감일 검사도 합니다');
});
