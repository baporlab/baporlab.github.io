# BAPOR Lab 홈페이지

https://baporlab.github.io

- **내용 수정은 관리 화면에서 합니다:** https://baporlab.github.io/admin
- 저장하면 1~2분 뒤 홈페이지에 자동으로 반영됩니다.
- 코드나 Git을 몰라도 됩니다. 아래 "관리자 매뉴얼"만 보면 됩니다.

---

## 1. 관리자 매뉴얼 (행정 담당자용)

### 로그인
1. https://baporlab.github.io/admin 에 접속합니다.
2. 교수님께 받은 **아이디와 임시 비밀번호**로 로그인합니다. GitHub 계정은 필요 없습니다.
3. 처음 로그인하면 본인이 쓸 비밀번호(12자 이상)를 새로 정합니다.
   - 비밀번호를 잊어버렸다면 교수님께 재설정을 요청하세요.

> 관리 화면의 버튼은 영어로 나옵니다. 자주 쓰는 버튼: **New**(새로 만들기), **Save**(저장), **Delete**(삭제)

### 논문 추가 (가장 자주 하는 일)
1. 왼쪽 메뉴 **논문**에서 **New**를 누릅니다.
2. **DOI** 칸에 DOI를 넣습니다. 예: `10.1007/s10877-026-01427-x`
   - `https://doi.org/...` 주소를 통째로 붙여넣어도 됩니다.
3. (선택) **뉴스 제목**에 한글 요약을 씁니다. 예: `심음 기반 수액반응성 예측 논문 게재`
4. **Save**를 누릅니다.
5. 제목, 저자, 저널, 게재일은 **비워 둡니다.** 1~2분 뒤 자동으로 채워집니다.
6. "홈 뉴스에 표시"가 켜져 있으면 홈 화면 News에도 자동으로 올라갑니다. 논문 소식을 뉴스에 따로 쓸 필요가 없습니다.

### 뉴스 추가 (수상, 과제 선정, 입학 등)
1. 왼쪽 메뉴 **뉴스**에서 **New**를 누릅니다.
2. 제목, 날짜, 분류를 입력합니다.
3. 필요하면 관련 링크(보도자료 등)와 내용을 넣습니다.
4. **Save**를 누릅니다.

### 구성원 추가 / 변경
- **새 구성원:** **구성원**에서 **New** → 이름, 구분, 직책, 사진, 표시 순서를 입력하고 **Save**를 누릅니다.
  - 사진은 세로(3:4) 사진이 잘 맞습니다. 파일을 끌어다 놓으면 됩니다.
  - **표시 순서**는 숫자가 작을수록 앞에 나옵니다. 기존 구성원은 10, 20, 30… 순서로 되어 있습니다. 두 사람 사이에 넣으려면 그 사이 숫자(예: 15)를 쓰세요.
- **졸업·퇴사:** 삭제하지 말고 **구분**을 **졸업생 (Alumni)** 으로 바꿉니다. Team 페이지의 Alumni 목록으로 옮겨집니다.

### 연구 이미지, 홈 화면, 연락처
- **연구 소개 이미지:** Research 페이지의 그림입니다. 이미지와 표시 순서를 정합니다.
- **사이트 설정 → 홈 화면:** 상단 사진 슬라이드, 연구실 소개글을 고칩니다.
- **사이트 설정 → 연락처·채용 안내:** 주소, 이메일, Join us 페이지 문구를 고칩니다.

### 반영이 안 될 때
- 저장하고 **2~3분**을 기다린 뒤 새로고침합니다. Mac은 `Cmd+Shift+R`, Windows는 `Ctrl+F5`를 누르면 캐시를 무시하고 새로 불러옵니다.
- 그래도 안 되면 입력 내용에 문제가 있을 수 있습니다. 이때 홈페이지는 **이전 상태 그대로 유지**되므로 망가지지는 않습니다.
  - 원인은 https://github.com/baporlab/baporlab.github.io/actions 에서 빨간 ✘ 항목을 눌러 확인할 수 있습니다.
  - 메시지는 한글로 나옵니다. 예: "같은 DOI가 두 번 등록되어 있습니다"
- **논문을 저장했는데 Publications 페이지에 안 보일 때:** DOI로 논문 정보를 가져오지 못한 것입니다. 홈페이지의 다른 내용은 정상으로 반영됩니다.
  - https://github.com/baporlab/baporlab.github.io/actions 에서 가장 위 실행을 누르면, 화면 위쪽 노란 알림과 아래 요약 표에 어떤 논문이 왜 빠졌는지 나옵니다.
  - DOI가 틀렸으면 고쳐서 다시 저장합니다. DOI가 맞는데도 계속 안 되면 제목, 저자, 저널, 게재일을 직접 입력하면 됩니다.
- 잘못 고친 내용은 모두 기록이 남아 있어서 언제든 되돌릴 수 있습니다. 담당 교수님께 알려 주세요.

---

## 2. 처음 한 번만 하는 설정 (관리 책임자용)

### 2-1. GitHub Pages 배포 방식 변경
저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿉니다.
기존 Jekyll 방식("Deploy from a branch")에서 바꾸는 것입니다.

### 2-2. 관리 화면 로그인 설정 (Sveltia CMS Additions)
GitHub Pages에는 서버가 없어서, 로그인을 처리할 작은 서비스를 Cloudflare(무료)에 한 번 띄워야 합니다.
**Cloudflare 계정은 설정하는 사람 한 명만** 있으면 됩니다. 행정 담당자에게는 Cloudflare 계정도 GitHub 계정도 필요 없습니다.
자세한 내용은 공식 문서를 참고하세요: https://sveltiacms.app/en/docs/additions/setup

1. **관리자 비밀키를 만듭니다.**
   - 터미널에서 `openssl rand -base64 32`를 실행합니다.
   - 나온 값은 **비밀번호 관리자에만** 보관합니다. 이 키를 가진 사람이 로그인 서비스 전체를 관리할 수 있습니다.
2. **Worker를 배포합니다.**
   - [Deploy 버튼](https://deploy.workers.cloudflare.com/?url=https://github.com/sveltia/sveltia-cms-additions/tree/main/templates/cloudflare)을 누릅니다.
   - Cloudflare에 로그인한 뒤 `ADMIN_SECRET` 칸에 1번 값을 넣습니다.
   - 이때 설정용 저장소가 배포하는 사람의 GitHub 계정에 복사됩니다.
3. **Worker 주소를 켭니다.**
   - Cloudflare 대시보드 → **Workers & Pages** → 해당 Worker → **Domains**에서 **Production URL**을 켭니다.
   - 주소(예: `https://sveltia-cms-additions.xxxx.workers.dev`)를 [public/admin/config.yml](public/admin/config.yml)의 `base_url`에 넣습니다.
4. **설정 마법사를 실행합니다.**
   - https://baporlab.github.io/admin 에서 **Use Admin Secret**을 고르고 1번 비밀키를 넣습니다.
   - ① 첫 관리자 계정을 만듭니다.
   - ② GitHub App을 만든 뒤, **Only select repositories → baporlab.github.io 하나만** 선택해 설치합니다.
5. **보안 체크리스트를 확인합니다.**
   - Cloudflare와 GitHub 계정에 2단계 인증을 켭니다.
   - 저장소에 기본 브랜치 강제 push·삭제 차단 규칙(ruleset)을 둡니다. 관리 화면 Administration → GitHub 항목에서도 경고로 알려줍니다.
   - 관리 화면 Administration 페이지에 새 버전 알림이 뜨면 업데이트합니다. 배포자 계정에 복사된 저장소로 Dependabot PR이 오면 병합하면 됩니다.

### 2-3. 행정 담당자 계정 만들기
1. 관리자 계정으로 https://baporlab.github.io/admin 에 로그인합니다.
2. 상단 **Administration → Users → Add User**를 누릅니다.
3. 아이디(영문 소문자), 이름, 역할 **Editor**를 입력합니다.
4. 화면에 나온 **아이디와 임시 비밀번호**를 행정 담당자에게 전달합니다. 이메일이 있으면 **Email to** 버튼으로 바로 보낼 수 있습니다.
5. 퇴사하거나 담당자가 바뀌면 삭제하지 말고 **Disable User**로 비활성화합니다. 비활성화하면 그 사람의 수정 권한이 즉시 취소됩니다.

---

## 3. 개발자용

**구성:** [Astro](https://astro.build) 정적 사이트 + [Sveltia CMS](https://github.com/sveltia/sveltia-cms)(`/admin`) + GitHub Actions → GitHub Pages

```
src/content/
  publications/*.yml   논문 (DOI만 있으면 빌드 시 Crossref로 나머지 자동 입력)
  news/*.md            뉴스 (논문 뉴스는 publications의 news: true 로 자동 생성)
  members/*.yml        구성원
  research/*.yml       연구 이미지
  settings/home.yml    홈 화면 (슬라이드, 소개글)
  settings/site.yml    사이트 이름, 연락처, 채용 안내
src/assets/images/     이미지 원본 (team / research / slider / logo / uploads). 관리 화면이 여기에 올립니다
src/lib/rules.mjs      여러 곳에서 함께 쓰는 규칙 (DOI 정리, 뉴스 분류, 구성원 구분, 이미지 주소)
src/content.schemas.ts 내용 파일의 틀
public/admin/          관리 화면 (config.yml 에 입력 폼 정의)
scripts/fill-doi.mjs       DOI → Crossref 메타데이터 자동 입력
scripts/check-content.mjs  중복 DOI, 사진 누락 등 입력 오류 검사 (빌드 전에 실행)
tests/                     기능별 테스트 (아래 "테스트")
.githooks/pre-push         푸시 전 자동 점검
eslint.config.mjs          코드 검사(ESLint) 설정
.nvmrc                     개발·배포에 쓰는 Node.js 버전
```

**이미지:** 원본은 `src/assets/images/`에 두고 지우거나 줄이지 않습니다. 내용 파일에는 `/images/team/kim.jpg`처럼 적고(관리 화면이 이렇게 저장), 빌드할 때 화면 크기에 맞는 WebP 파일을 만들어 씁니다([src/components/Photo.astro](src/components/Photo.astro), [src/lib/images.ts](src/lib/images.ts)). 새 사진을 올리면 다음 빌드에서 저절로 처리됩니다. 페이지에 이미지를 넣을 때는 `<img>` 대신 `<Photo>`를 씁니다.

**Node.js 버전:** 24를 씁니다([.nvmrc](.nvmrc), 배포도 이 파일을 읽습니다). nvm을 쓰면 `nvm use`로 맞춰집니다. 최소 버전은 22.23.4입니다(`package.json`의 `engines`).

**로컬 실행**

```bash
npm ci             # package-lock.json 그대로 설치
npm run dev        # http://localhost:4321 (관리 화면은 /admin/index.html)
npm run fill-doi   # DOI 자동 입력만 실행
npm run build      # 콘텐츠 검사 + 빌드 (dist/)
npm run preview    # 빌드 결과(dist/)를 배포와 같은 모습으로 보기
```

로컬 관리 화면에서는 로그인·저장하지 않습니다. 관리 화면은 실제 저장소의 `master`에 바로 저장하도록 설정되어 있습니다. 로컬에서는 파일을 직접 고쳐 확인합니다.

**검사** (코드를 고친 뒤 올리기 전에)

```bash
npm run verify     # 아래 네 가지를 차례로 실행
npm run lint       # 코드 검사 (ESLint)
npm run typecheck  # 타입 검사 (astro check)
npm test           # 테스트 전체 (아래 "테스트")
npm run build      # 콘텐츠 검사 + 빌드
```

**푸시 전 자동 점검:** 저장소를 받은 뒤 한 번 `npm run hooks`를 실행해 두면, `git push` 할 때마다 `npm run verify`가 먼저 돌고 실패하면 푸시되지 않습니다([.githooks/pre-push](.githooks/pre-push)).
- `master`로 바로 푸시하는 것도 막습니다. `master`에 올리면 곧바로 실제 사이트에 배포되기 때문입니다.
- 끄기: `git config --unset core.hooksPath`. 한 번만 건너뛰기: `git push --no-verify`.
- 내 컴퓨터에서 푸시할 때만 돕니다. 관리 화면과 봇이 GitHub에서 하는 저장에는 영향이 없습니다.

**테스트** (Node.js 내장 테스트 러너, 추가 설치 없음)

```bash
npm test                                      # 전체 (약 5초)
node --test tests/fill-doi.test.mjs           # 한 기능만: 파일 하나
npm test -- --test-name-pattern="논문"         # 이름에 "논문"이 들어간 테스트만
npm run test:code                             # 코드 테스트만 (tests/ 바로 아래)
npm run test:live                             # 지금 실제 내용으로 확인하는 테스트만 (tests/live/)
```

테스트는 두 묶음입니다.
- **코드 테스트** (`tests/*.test.mjs`): 시험용 내용을 만들어 쓰므로 실제 내용이 바뀌어도 결과가 같습니다. 실패하면 배포를 막습니다.
- **실제 내용 테스트** (`tests/live/`): 지금 `src/content/`로 만든 페이지를 확인합니다. 내 컴퓨터와 PR에서는 실패로 처리하지만, `master`에서는 실패해도 배포를 계속하고 실행 기록에만 남깁니다. 담당자가 관리 화면에서 저장한 내용 때문에 사이트 갱신이 막히면 안 되기 때문입니다.

| 파일 (`tests/`) | 확인하는 것 |
|---|---|
| `rules.test.mjs` | 함께 쓰는 규칙: DOI 정리, 뉴스 분류, 구성원 구분, 이미지 주소와 크기 |
| `content-schema.test.mjs` | 내용 파일의 틀 |
| `cms-config.test.mjs` | 관리 화면 설정이 사이트 규칙·틀·이미지 폴더와 맞는지 |
| `check-content.test.mjs` | 빌드 전 내용 검사가 무엇을 막고 무엇을 경고만 하는지 |
| `fill-doi.test.mjs`, `fill-doi-crossref.test.mjs` | 논문 정보 자동 입력 (가짜 Crossref 서버 사용, 인터넷 불필요) |
| `pages-content.test.mjs` | 시험용 내용을 넣었을 때 페이지가 맞게 바뀌는지 (실제 내용은 건드리지 않음) |
| `workflow.test.mjs` | 배포 워크플로가 지켜야 할 조건 (master만 배포, 권한) |
| `git-hook.test.mjs` | 푸시 전 자동 점검 |
| `live/pages.test.mjs` | 실제 내용으로 만든 페이지: 내용 파일에 적은 것이 나오는지, 링크·이미지가 깨지지 않았는지 |
| `live/content.test.mjs` | 실제 내용이 틀과 빌드 전 검사를 통과하는지 |

**테스트 규칙:** 기능을 추가하거나 고치면 그 동작을 확인하는 테스트를 **같은 커밋**에 넣습니다.
- 테스트 이름은 무엇을 확인하는지 한국어로 씁니다. 기능별로 파일을 나눕니다.
- 개수나 문구를 테스트에 적어 두지 않고 `src/content/`의 파일에서 읽어 비교합니다(내용이 늘어도 깨지지 않게).
- 실제 내용을 읽는 테스트는 `tests/live/`에만 둡니다. 담당자가 넣을 수 있는 어떤 내용에도 잘못 실패하지 않게 씁니다(내용이 맞는지는 `scripts/check-content.mjs`가 봅니다).
- 화면이 내용에 따라 달라지는 기능은 `buildSite({ 파일: 내용 })`으로 시험용 내용을 넣어 빌드해 확인합니다([tests/helpers.mjs](tests/helpers.mjs)). 시험용 글을 `src/content/`에 커밋하지 않습니다.
- 새 테스트는 일부러 코드를 틀리게 고쳐 실제로 실패하는지 한 번 확인합니다.

`master`에 push하면 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)이 다음 순서로 실행됩니다. PR에서는 2~5번만 실행해 확인합니다(DOI 조회와 배포는 하지 않음).
1. DOI 자동 입력, 결과가 있으면 커밋
2. 콘텐츠 검사
3. 빌드
4. 코드 검사 (lint, 타입, 코드 테스트)
5. 실제 내용으로 페이지 확인 (`master`에서는 실패해도 배포를 계속하고 실행 기록에만 남김)
6. GitHub Pages 배포

2~4번에서 실패하면 배포되지 않고 기존 사이트가 유지됩니다.
