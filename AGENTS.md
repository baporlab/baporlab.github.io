# 개발 규칙 (사람·AI 공통)

이 저장소의 코드를 고치는 사람과 AI 도구가 지킬 규칙입니다. 사용법과 구조는 `README.md`의 "3. 개발자용"에 있습니다.

## 먼저 알아 둘 것

- **`master`에 올리면 곧바로 실제 사이트에 배포됩니다.** 브랜치를 따로 만들지 않고 로컬 `master`에서 작업·커밋하며, 푸시는 사용자 OK를 받은 뒤에만 합니다. 푸시할 때 `.githooks/pre-push`가 `npm run verify`를 먼저 돌립니다(master 푸시를 막지는 않음).
- **`src/content/`는 행정 담당자가 관리 화면(`/admin`)으로 넣은 내용입니다.** 요청 없이 고치거나 지우지 않습니다. 시험용으로 만든 글은 커밋하기 전에 지웁니다.
- 관리 화면과 DOI 자동 입력 봇은 `master`에 바로 커밋합니다. 브랜치를 오래 두면 내용 파일이 달라지므로 합치기 전에 `master`를 받아 다시 확인합니다.

## 바꿀 때 함께 보는 곳

같은 규칙이 네 곳에 걸려 있습니다. 하나를 고치면 나머지도 맞춥니다. 어긋나면 테스트가 알려 줍니다.

| 무엇 | 파일 |
|---|---|
| 공통 규칙(DOI, 뉴스 분류, 구성원 구분·직책 순서, 모집 분야, 이미지 주소) | `src/lib/rules.mjs` |
| 내용 파일의 틀 | `src/content.schemas.ts` |
| 관리 화면의 입력 칸 | `public/admin/config.yml` (`tests/cms-config.test.mjs`가 위 두 곳과 비교) |
| 빌드 전 입력 검사 | `scripts/check-content.mjs` |

- Crossref 응답을 논문 칸으로 바꾸는 규칙은 `public/admin/crossref.js` 한 곳에 있고, 관리 화면(`public/admin/doi-autofill.js`)과 `scripts/fill-doi.mjs`가 함께 씁니다. 사이트 빌드는 `public/`의 파일을 불러올 수 없어 DOI 정리는 `src/lib/rules.mjs`에도 있습니다(`tests/crossref.test.mjs`가 둘을 비교).
- 관리 화면에서 저장할 수 있는 내용은 틀과 검사를 통과해야 합니다. 막아야 할 것이 관리 화면에서 저장될 수 있다면 오류가 아니라 경고로 둡니다(담당자의 다른 내용까지 배포가 막히지 않게).
- 배포 워크플로(`.github/workflows/deploy.yml`)는 로컬에서 실행할 수 없습니다. 지켜야 할 조건은 `tests/workflow.test.mjs`에 적고, 합친 뒤 첫 실행을 확인합니다.
- 관리 화면 프로그램의 버전과 `integrity`는 `public/admin/index.html`에서 함께 바꿉니다(README "관리 화면(CMS) 버전 올리기").
- 페이지에 이미지를 넣을 때는 `<img>` 대신 `src/components/Photo.astro`를 씁니다.

## 확인

- 올리기 전에 `npm run verify`(lint, 타입 검사, 빌드, 테스트)가 통과해야 합니다. `npm run hooks`를 한 번 실행하면 푸시할 때 저절로 돕니다.
- 테스트는 `tests/*.test.mjs`(시험용 내용, 배포를 막음)와 `tests/live/`(실제 내용, `master`에서는 배포를 막지 않음) 두 묶음입니다. 새 기능에는 앞쪽에 테스트를 더합니다.
- 화면이 바뀌면 안 되는 변경(정리, 의존성 갱신 등)은 고치기 전과 후의 `dist/`를 비교해 같은지 봅니다.
- 새 패키지는 꼭 필요할 때만 더합니다. 의존성 새 버전은 Dependabot(`.github/dependabot.yml`)이 매주 PR로 알립니다.

## 쓰는 말

- 코드 주석과 문서는 한국어로, 담당자가 읽는 메시지(검사 결과, 실행 요약)는 개발 용어 없이 씁니다.
- 커밋 메시지는 한국어로 씁니다. 앞의 종류와 범위만 영어로 둡니다(`fix(check-content): 뉴스 날짜 달력 검사`처럼). 본문은 짧은 개조식이면 됩니다. 문서와 커밋 메시지에 이모지를 쓰지 않습니다.
