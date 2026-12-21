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

> 관리 화면의 버튼은 브라우저 언어를 따릅니다. 한국어 브라우저에서는 **새로 만들기**, **저장**, **삭제**로, 영어 브라우저에서는 **New**, **Save**, **Delete**로 나옵니다. 아래 설명의 New·Save·Delete는 이 버튼들을 가리킵니다.

### 모집 공고 올리기 / 고치기 / 내리기 (Join us 페이지)
- **올리기:** 왼쪽 메뉴 맨 위 **모집 공고**에서 **새로 만들기**를 누르고 **제목**을 적은 뒤 **저장**합니다. 나머지 칸은 필요한 것만 채웁니다.
  - **모집 분야:** 박사후연구원, 대학원생, 연구원, 인턴, 기타 중에서 고릅니다.
  - **마감일:** 비워 두면 "상시 모집"으로 나옵니다. 마감일 다음 날부터는 저절로 "마감된 공고"로 내려가므로 따로 손댈 필요가 없습니다.
  - **지원 방법·연락처:** 비워 두면 연구실 대표 이메일로 문의하라고 나옵니다.
- **고치기:** 목록에서 공고를 눌러 고친 뒤 **저장**합니다. 마감을 늦추려면 마감일만 바꾸면 됩니다.
- **내리기:** 공고를 열어 **홈페이지에 공개**를 끄고 저장하면 홈페이지에서 숨겨집니다(글은 남아 있어 다시 켤 수 있습니다). 아예 지우려면 목록에서 공고를 고르고 **삭제**를 누릅니다.
- 저장하고 1~2분 뒤 https://baporlab.github.io/vacancies/ 에서 확인합니다. 모집 중인 공고가 하나도 없으면 "지금 모집 중인 공고가 없습니다"와 문의 연락처가 나옵니다.

### 논문 추가 (가장 자주 하는 일)
1. 왼쪽 메뉴 **논문**에서 **New**를 누릅니다.
2. **DOI** 칸에 DOI를 넣습니다. 예: `10.1007/s10877-026-01427-x`
   - `https://doi.org/...` 주소를 통째로 붙여넣어도 됩니다. 칸에는 DOI만 남습니다.
   - 잠깐 뒤 DOI 칸 아래에 "찾았습니다: 논문 제목"이 나오면 맞는 논문이고, 제목·저자·저널·게재일 칸이 그 자리에서 채워집니다(오른쪽 미리 보기에도 보임). "찾지 못했습니다"가 나오면 DOI를 다시 확인합니다.
3. (선택) **뉴스 제목**에 한글 요약을 씁니다. 예: `심음 기반 수액반응성 예측 논문 게재`
4. **Save**를 누릅니다.
5. 제목, 저자, 저널, 게재일은 **비워 둡니다.** 위에서 채워지지 않은 칸도 저장할 때 채워집니다. 직접 쓴 값은 바꾸지 않습니다.
   - 저장하면 논문 목록으로 돌아갑니다. 목록은 **게재일 순서**라서 예전 논문은 맨 위가 아니라 그 날짜 자리(아래쪽)에 들어갑니다. 화면 위쪽 알림에 어느 날짜 자리인지 나옵니다. 목록 맨 위에 없다고 다시 만들지 않습니다.
   - 화면 위쪽에 "정보를 지금 가져오지 못했습니다"가 나오면 그대로 두면 됩니다. 홈페이지에 반영할 때 한 번 더 시도합니다.
   - "Crossref에서 찾지 못한 DOI입니다"가 나오면 DOI가 맞는지 확인하고, 맞으면 제목, 저자, 저널, 게재일을 직접 입력합니다.
   - 이미 올린 DOI를 다시 넣으면 DOI 칸에 "이 값은 다른 엔트리에서 사용 중입니다"가 나오고 저장되지 않습니다. 이미 있는 논문을 열어 고치면 됩니다.
6. "홈 뉴스에 표시"가 켜져 있으면 홈 화면 News에도 자동으로 올라갑니다. 논문 소식을 뉴스에 따로 쓸 필요가 없습니다.

### 뉴스 추가 (수상, 과제 선정, 입학 등)
1. 왼쪽 메뉴 **뉴스**에서 **New**를 누릅니다.
2. 제목, 날짜, 분류를 입력합니다.
3. 필요하면 관련 링크(보도자료 등)와 내용을 넣습니다.
4. **Save**를 누릅니다.

### 구성원 추가 / 변경
- **새 구성원:** **구성원**에서 **New** → 이름, 구분, 직책, 사진을 입력하고 **Save**를 누릅니다.
  - 사진은 세로(3:4) 사진이 잘 맞습니다. 파일을 끌어다 놓으면 됩니다.
- **보이는 순서:** 순서 숫자는 넣지 않습니다. Team 페이지는 구분마다 **직책 순**(교수 → 박사후연구원·연구교수 → 박사과정 → 석사과정 → 학부생·인턴 → 연구원 → 행정)으로 자동 정렬되고, 새 구성원은 같은 직책의 맨 끝에 나옵니다.
  - 같은 직책 안의 순서는 **사이트 설정 → 구성원 순서**에서 이름 줄의 손잡이(가운데 `=`)를 끌어서 바꾸고 **Save**를 누릅니다.
  - 새 구성원의 자리를 바꾸려면 그 화면 맨 아래 **추가**로 넣은 뒤 끌어 옮깁니다. 직책을 바꾸면(예: 석사과정 → 박사과정) 자리는 알아서 옮겨집니다.
- **졸업·퇴사:** 삭제하지 말고 **구분**을 **졸업생 (Alumni)** 으로 바꿉니다. Team 페이지의 Alumni 목록으로 옮겨집니다.

### 연구 이미지, 홈 화면, 연락처
- **연구 소개 이미지:** Research 페이지의 그림입니다. 이미지와 설명을 넣고 **Save**를 누르면 맨 끝에 나옵니다. 순서 숫자는 넣지 않습니다. 순서는 **사이트 설정 → 연구 이미지 순서**에서 줄의 손잡이를 끌어서 바꾸고 **Save**를 누릅니다. 새 이미지의 자리를 바꾸려면 그 화면 맨 아래 **추가**로 넣은 뒤 끌어 옮깁니다.
- **사이트 설정 → 홈 화면:** 상단 사진 슬라이드, 연구실 소개글을 고칩니다.
- **사이트 설정 → 연락처·채용 안내:** 주소, 이메일, Join us 페이지 맨 위에 늘 보이는 안내 글을 고칩니다. (공고는 **모집 공고** 메뉴에서 올립니다.)

### 반영이 안 될 때
- 저장하고 **2~3분**을 기다린 뒤 새로고침합니다. Mac은 `Cmd+Shift+R`, Windows는 `Ctrl+F5`를 누르면 캐시를 무시하고 새로 불러옵니다.
- 그래도 안 되면 입력 내용에 문제가 있을 수 있습니다. 이때 홈페이지는 **이전 상태 그대로 유지**되므로 망가지지는 않습니다.
  - 원인은 https://github.com/baporlab/baporlab.github.io/actions 에서 빨간 ✘ 항목을 눌러 확인할 수 있습니다.
  - 메시지는 한글로 나옵니다. 예: "게재일이 날짜가 아니거나 달력에 없는 날짜입니다"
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

코드를 고칠 때 지킬 규칙(함께 고칠 파일, 확인 방법)은 [AGENTS.md](AGENTS.md)에 있습니다.

```
src/content/
  publications/*.yml   논문 (DOI만 있으면 관리 화면에서 저장할 때 Crossref로 나머지 자동 입력, 못 채우면 빌드 때 다시)
  news/*.md            뉴스 (논문 뉴스는 publications의 news: true 로 자동 생성)
  openings/*.md        모집 공고 (Join us 페이지). 공고가 없으면 폴더도 없습니다
  members/*.yml        구성원
  research/*.yml       연구 이미지
  settings/home.yml    홈 화면 (슬라이드, 소개글)
  settings/site.yml    사이트 이름, 연락처, Join us 맨 위 안내 글
  settings/team.yml    구성원 순서 (같은 직책 안에서 보일 순서, 구성원 파일 이름 목록)
  settings/research_order.yml  연구 이미지 순서 (Research 페이지에 보일 순서, 연구 이미지 파일 이름 목록)
src/assets/images/     이미지 원본 (team / research / slider / logo / uploads). 관리 화면이 여기에 올립니다
src/lib/rules.mjs      여러 곳에서 함께 쓰는 규칙 (DOI 정리, 뉴스 분류, 구성원 구분과 직책 순서, 연구 이미지 순서, 모집 분야와 마감 판정, 이미지 주소)
src/lib/seo.mjs        검색·공유 정보 (페이지별 설명 문구, sitemap·robots.txt, 구조화 데이터, 언어 표시)
src/content.schemas.ts 내용 파일의 틀
public/admin/          관리 화면 (config.yml 에 입력 폼 정의)
  doi-autofill.js      논문 입력 돕기: DOI 미리 찾기 표시와 빈 칸 미리 채우기, 저장 때 빈 칸 채우기(preSave), 저장 뒤 알림(postSave)
  crossref.js          Crossref 응답 → 논문 칸 규칙 (관리 화면과 scripts/fill-doi.mjs가 함께 씀)
scripts/fill-doi.mjs       DOI → Crossref 메타데이터 자동 입력
scripts/check-content.mjs  DOI 형식, 사진 누락 등 입력 오류 검사, 중복 DOI 경고 (빌드 전에 실행)
scripts/dev-admin.mjs      개발용 관리 화면 (/admin-dev/, 개발 서버에서만)
scripts/check-links.mjs    내용에 적힌 외부 링크·논문 DOI가 열리는지 확인 (매주, .github/workflows/links.yml)
tests/                     기능별 테스트 (아래 "테스트")
.githooks/pre-push         푸시 전 자동 점검
eslint.config.mjs          코드 검사(ESLint) 설정
.nvmrc                     개발·배포에 쓰는 Node.js 버전
.npmrc                     다른 Node 버전으로 설치하면 멈추게 하는 설정
```

**이미지:** 원본은 `src/assets/images/`에 두고 지우거나 줄이지 않습니다. 내용 파일에는 `/images/team/kim.jpg`처럼 적고(관리 화면이 이렇게 저장), 빌드할 때 화면 크기에 맞는 WebP 파일을 만들어 씁니다([src/components/Photo.astro](src/components/Photo.astro), [src/lib/images.ts](src/lib/images.ts)). 새 사진을 올리면 다음 빌드에서 저절로 처리됩니다. 페이지에 이미지를 넣을 때는 `<img>` 대신 `<Photo>`를 씁니다.

**의존성 덮어쓰기:** `package.json`의 `overrides`로 css-what을 8.1.0 이상으로 올려 둡니다(Astro → svgo가 쓰는 취약한 7.0.0 대신). Astro가 고쳐진 판을 직접 쓰게 되면 지워도 됩니다. 확인: `npm audit`, [tests/deps.test.mjs](tests/deps.test.mjs).

**Node.js 버전:** 개발과 배포 모두 24를 씁니다([.nvmrc](.nvmrc), 배포도 이 파일을 읽습니다). nvm을 쓰면 `nvm use`로 맞춰집니다. `package.json`의 `engines`는 24.16.0 이상이고(코드 검사 도구 `eslint-plugin-astro`가 24에서는 24.16.0부터 지원), [.npmrc](.npmrc)의 `engine-strict` 때문에 다른 버전에서는 `npm install`·`npm ci`가 멈춥니다.

**로컬 실행**

```bash
npm ci             # package-lock.json 그대로 설치
npm run dev        # http://localhost:4321 (개발용 관리 화면은 /admin-dev/)
npm run fill-doi   # DOI 자동 입력만 실행
npm run build      # 콘텐츠 검사 + 빌드 (dist/)
npm run preview    # 빌드 결과(dist/)를 배포와 같은 모습으로 보기
```

**개발용 관리 화면** (로그인 없이 내 컴퓨터의 파일만 고칩니다)

1. `npm run dev`를 켭니다.
2. **Chrome이나 Edge**로 http://localhost:4321/admin-dev/ 를 엽니다. (Safari·Firefox는 폴더에 쓰는 기능이 없어 안 됩니다.)
3. **로컬 저장소로 작업**을 누르고, 폴더 고르는 창에서 **이 저장소의 맨 위 폴더**(`.git`이 있는 `baporlab.github.io`)를 고릅니다. 브라우저가 "파일을 수정하도록 허용할까요?"라고 물으면 허용합니다.
4. 글을 올리거나 고치고 **저장**하면 작업 폴더의 파일이 바로 바뀝니다. http://localhost:4321 에서 결과를 보고, `git status`로 바뀐 파일을 확인합니다.

- 실제 관리 화면과 같은 칸·메뉴가 나옵니다. [public/admin/config.yml](public/admin/config.yml) 하나를 같이 쓰고 저장소 연결 부분만 바꿔 내려 주기 때문입니다([scripts/dev-admin.mjs](scripts/dev-admin.mjs)).
- 여기서는 GitHub 로그인도, GitHub 저장도 되지 않습니다. 실제 저장소 이름과 로그인 서비스 주소를 뺐고, 브라우저가 GitHub에 접속하지 못하게 막아 두었습니다. "액세스 토큰으로 로그인" 버튼은 보이지만 눌러도 실패합니다.
- 저장은 지금 체크아웃된 브랜치의 작업 폴더에 파일을 쓰는 것뿐입니다. 커밋과 푸시는 하지 않습니다. 관리 화면 설정의 "변경 사항을 Git에 커밋"은 끈 채로 둡니다.
- 개발 서버에서만 열립니다. 배포본(`dist/`)에는 들어가지 않습니다(`tests/dev-admin.test.mjs`가 검사).
- 시험용으로 만든 글은 커밋하기 전에 지웁니다.
- http://localhost:4321/admin/index.html (실제 관리 화면)에서는 로그인하지 않습니다. 로그인하면 실제 저장소의 `master`에 바로 저장되어 사이트에 배포됩니다.

**관리 화면(CMS) 버전 올리기:** 관리 화면 프로그램은 [public/admin/index.html](public/admin/index.html)에서 unpkg의 정해진 버전(`@sveltia/cms@5.15.0`)을 불러옵니다. `integrity` 값은 그 버전 원본 파일의 지문이라, CDN의 파일이 바뀌거나 중간에 바꿔치기되면 브라우저가 실행하지 않습니다(관리 화면이 빈 화면으로 열림). 버전을 올릴 때는 주소의 버전과 `integrity`를 함께 바꿉니다.

```bash
V=5.15.0   # 올릴 버전
curl -sL "https://unpkg.com/@sveltia/cms@$V/dist/sveltia-cms.js" | openssl dgst -sha384 -binary | openssl base64 -A
# 출력 앞에 sha384- 를 붙여 integrity에 넣습니다.
```

큰 판올림은 입력 화면이 달라질 수 있으므로 개발용 관리 화면(위)에서 글 올리기·사진 올리기·저장을 먼저 해 봅니다. 논문은 DOI를 넣었을 때 칸 아래에 "찾았습니다"가 나오고 제목·저자·저널·게재일이 바로 채워지는지, 저장했을 때 제목 등이 바로 채워지고 위쪽에 "저장했습니다" 알림이 나오는지(저장 직전·직후 이벤트 `preSave`, `postSave`), 이미 있는 DOI를 주소째 넣으면 저장이 막히는지(`unique`)도 봅니다. 주소에 버전을 빼거나 `@latest`를 쓰지 않습니다(`tests/cms-config.test.mjs`가 검사).

**논문 정보 자동 입력:** 관리 화면에서 DOI를 넣으면 입력을 멈춘 뒤 0.6초 만에 Crossref에서 미리 찾아 DOI 칸 아래에 결과를 보여 주고, 찾으면 빈 칸(제목, 저자, 저널, 게재일)을 그 자리에서 채웁니다. 주소째 붙여 넣은 값은 칸에서 DOI만 남깁니다. CMS에는 다른 칸을 채우는 공개 방법이 없어서(커스텀 위젯은 자기 칸만 바꿀 수 있고 내부 저장소는 밖에 열려 있지 않음), CMS의 입력 칸(`section[data-key-path="…"]`)을 찾아 사람이 입력한 것처럼 값과 입력 이벤트를 보냅니다. 저자는 목록의 추가 버튼을 눌러 하나씩 넣고 다 넣으면 "모두 접기" 상태로 둡니다(접힌 항목은 입력란이 없어, 다시 채울 때는 먼저 펼쳐 확인하고 펼치지 못하면 저자 칸은 건드리지 않음). 중간에 막히면 이 기능이 넣은 저자만 지웁니다. CMS를 올려 칸 모양이 바뀌면 표시와 미리 채우기만 안 되고 저장과 저장 때 채우기는 그대로 됩니다. 미리 채운 뒤 DOI를 바꾸면 미리 채운 값 그대로인 칸만 새 논문 값으로 바꾸고, 사람이 고친 칸은 두습니다. 커스텀 위젯(`registerFieldType`)은 기본 칸에만 있는 같은 DOI 막기(`unique`)가 빠지고, 등록이 깨지면 관리 화면 전체가 열리지 않아 쓰지 않았습니다. 칸 채우기는 두 번 시도합니다. 먼저 관리 화면에서 저장하는 순간 [public/admin/doi-autofill.js](public/admin/doi-autofill.js)가 브라우저에서 Crossref에 물어 빈 칸만 채웁니다(8초까지 기다림, 실패해도 저장은 진행하고 화면 위에 안내). 거기서 못 채운 칸은 배포 때 `scripts/fill-doi.mjs`가 다시 채웁니다. 응답을 칸으로 바꾸는 규칙(하이픈 정리 등)은 `public/admin/crossref.js` 하나를 둘이 함께 씁니다. 같은 DOI는 관리 화면이 글자가 똑같을 때만 막고(`unique`), 주소 형태나 대소문자만 다른 중복은 빌드 검사가 경고하며 사이트에는 하나만 보입니다(`rules.mjs`의 `uniqueByDoi`).

**모집 공고(Join us)의 마감 처리:** 사이트는 내용을 저장할 때만 새로 만들어지므로, 마감일이 지나도 페이지가 저절로 다시 만들어지지는 않습니다. 그래서 두 번 나눕니다. 빌드할 때 그날(한국 시간) 기준으로 모집 중·마감을 나누고, 방문자가 페이지를 열 때 [src/pages/vacancies.astro](src/pages/vacancies.astro)의 스크립트가 그날(한국 시간) 기준으로 지난 공고를 "마감된 공고"로 내립니다. 규칙은 `src/lib/rules.mjs`의 `isClosed`, `todayInKorea` 한곳에 있습니다. 스크립트를 끈 브라우저와 검색 엔진에는 마지막으로 빌드한 날 기준으로 보입니다.

**검색·공유 정보:** 화면에는 보이지 않고 검색 엔진과 링크 미리보기(카카오톡, 슬랙 등)가 읽는 정보입니다. 문구와 규칙은 `src/lib/seo.mjs` 한 곳에 있고, 모든 페이지의 머리 부분(`src/layouts/Base.astro`)이 이것을 씁니다.

- **sitemap과 robots.txt:** `/sitemap.xml`은 `src/pages/`의 페이지 파일에서 저절로 만들어집니다(`src/pages/sitemap.xml.ts`). 페이지를 더하면 함께 늘어나고, 404와 관리 화면(`/admin/`)은 들어가지 않습니다. `/robots.txt`는 sitemap 주소를 알립니다. 관리 화면은 robots.txt로 막지 않고 그 페이지의 `noindex` 표시로 검색에서 뺍니다(막으면 검색 엔진이 `noindex`를 읽지 못합니다).
- **제목과 설명:** 제목은 `페이지 이름 · 사이트 이름`이고, 홈은 `사이트 이름 · 홈 화면의 큰 제목`입니다. 설명 문구는 `seo.mjs`의 `describe`에 있습니다. 홈은 소개 글의 앞 문장, Team은 구성원이 있는 구분, Research는 연구 그림 제목, Publications는 논문 수와 연도를 내용에서 읽어 만들기 때문에 관리 화면에서 내용을 바꾸면 함께 바뀝니다. 새 페이지를 만들면 `<Base title="…" description="…">`으로 넘겨 줍니다.
- **공유 미리보기:** 그림은 연구실 로고 원본(`src/assets/images/logo/lab-logo.jpg`, 743x416) 한 장을 모든 페이지에 씁니다. 그림을 바꾸려면 이 파일을 바꾸면 됩니다(JPEG나 PNG, 가로 1200 세로 630 정도가 알맞습니다).
- **구조화 데이터(JSON-LD):** 홈에는 연구실 정보(이름, 주소, 이메일, 로고)와 사이트 이름, Publications에는 화면에 보이는 논문 목록(제목, 저자, 학술지, 연도, DOI)을 싣습니다. 내용 파일의 값만 쓰고 빈 칸은 싣지 않습니다. 논문을 올리면 저절로 늘어납니다.
- **언어 표시:** 페이지 전체는 한국어(`lang="ko"`)입니다. 소개 글, 소식, 모집 공고, 안내 문구가 한국어이기 때문입니다. 영어로만 된 부분(메뉴, 논문, 직책 등)에는 `lang="en"`을 붙입니다. 내용은 관리 화면에서 바뀌므로 한글이 있는지 보고 정합니다(`langOf`).

**검사** (코드를 고친 뒤 올리기 전에)

```bash
npm run verify     # 아래 네 가지를 차례로 실행
npm run lint       # 코드 검사 (ESLint)
npm run typecheck  # 타입 검사 (astro check)
npm run build      # 콘텐츠 검사 + 빌드
npm test           # 테스트 전체 (아래 "테스트")
```

**푸시 전 자동 점검:** 저장소를 받은 뒤 한 번 `npm run hooks`를 실행해 두면, `git push` 할 때마다 `npm run verify`가 먼저 돌고 실패하면 푸시되지 않습니다([.githooks/pre-push](.githooks/pre-push)).
- `master`로 푸시할 때도 같은 점검을 돌리고, 통과하면 푸시됩니다(막지는 않음). `master`에 올리면 곧바로 실제 사이트에 배포되므로 점검이 통과한 것만 올라갑니다.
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
| `rules.test.mjs` | 함께 쓰는 규칙: DOI 정리, 뉴스 분류, 구성원 구분과 직책 순서, 이미지 주소와 크기 |
| `content-schema.test.mjs` | 내용 파일의 틀 |
| `cms-config.test.mjs` | 관리 화면 설정이 사이트 규칙·틀·이미지 폴더와 맞는지 |
| `check-content.test.mjs` | 빌드 전 내용 검사가 무엇을 막고 무엇을 경고만 하는지 |
| `fill-doi.test.mjs`, `fill-doi-crossref.test.mjs` | 논문 정보 자동 입력 (가짜 Crossref 서버 사용, 인터넷 불필요) |
| `crossref.test.mjs` | 관리 화면 논문 입력 돕기: 미리 찾기 표시, 미리 채울 칸 고르기(직접 쓴 값 유지), 저장 때 빈 칸만 채움, 실패해도 저장, 저장 뒤 알림, fill-doi와 같은 규칙 (가짜 응답) |
| `pages-content.test.mjs` | 시험용 내용을 넣었을 때 페이지가 맞게 바뀌는지 (실제 내용은 건드리지 않음) |
| `workflow.test.mjs` | 배포 워크플로가 지켜야 할 조건 (master만 배포, 권한) |
| `git-hook.test.mjs` | 푸시 전 자동 점검 |
| `openings.test.mjs` | 모집 공고: 모집 중·마감·상시·비공개·공고 없음, 마감 판정 |
| `dev-admin.test.mjs` | 개발용 관리 화면: GitHub에 닿지 않는지, 배포본에 안 들어가는지 |
| `check-links.test.mjs` | 외부 링크 검사: 주소 뽑기, 공개 안 한 글 빼기, DOI는 넘겨주기만 확인, 경고·끊김 판정, 다시 묻기 (가짜 응답) |
| `deps.test.mjs` | 의존성 덮어쓰기: 보안 수정판(css-what 8.1 이상)이 깔리고 svgo가 그대로 동작하는지 |
| `seo.test.mjs` | 검색·공유 정보: sitemap, robots.txt, 페이지별 제목·설명, 공유 미리보기, 구조화 데이터, 언어 표시 |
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
3. 빌드 (사진 WebP 변환 결과는 지난 실행의 캐시를 받아 바뀐 사진만 새로 만듦)
4. 코드 검사 (lint, 타입, 코드 테스트)
5. 실제 내용으로 페이지 확인 (`master`에서는 실패해도 배포를 계속하고 실행 기록에만 남김)
6. GitHub Pages 배포

2~4번에서 실패하면 배포되지 않고 기존 사이트가 유지됩니다.

**Actions 판 고정:** 워크플로의 `uses:`는 태그(`@v5`) 대신 커밋 SHA로 적고 뒤에 판을 주석으로 답니다(`tests/workflow.test.mjs`가 검사). 태그가 다른 코드로 옮겨져도 저장소에 쓰기 권한이 있는 작업에서 모르는 코드가 돌지 않게 하려는 것입니다. 판을 올릴 때는 `git ls-remote --tags https://github.com/actions/checkout.git`처럼 새 태그의 SHA를 찾아 SHA와 주석을 함께 바꿉니다.

**외부 링크 검사:** 매주 월요일 09시(한국 시간)에 Actions의 **Check external links**([.github/workflows/links.yml](.github/workflows/links.yml))가 내용에 적힌 외부 링크와 논문 DOI를 확인합니다. 끊긴 링크가 있으면 실행이 실패로 표시되고, 실행 화면의 Summary에 주소와 파일이 나옵니다. 403·429는 사이트가 자동 접속을 막은 경우가 많아 경고만 합니다. 직접 실행: `npm run check-links`. 사이트 배포와는 관계없습니다. 저장소에 60일 동안 활동이 없으면 GitHub가 정기 실행을 멈추므로, 그때는 Actions 화면에서 다시 켭니다.
