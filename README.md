# BAPOR Lab 홈페이지

- 홈페이지: https://baporlab.github.io
- 관리 화면: https://baporlab.github.io/admin

관리 화면에서 저장하면 몇 분 안에 홈페이지에 저절로 반영됩니다.

| 이런 분이라면 | 볼 곳 |
|---|---|
| 논문·뉴스·구성원·모집 공고를 올리는 분 | [1부 작성자용](#1부-작성자용) |
| 로그인 서비스와 계정을 맡은 분 | [2부 운영 책임자용](#2부-운영-책임자용) |
| 코드를 고치는 분 | [3부 개발자용](#3부-개발자용), [AGENTS.md](AGENTS.md) |

---

## 1부 작성자용

코드나 GitHub을 몰라도 됩니다. 이 부분만 보면 됩니다.

### 1-1. 로그인과 화면 둘러보기

1. 관리 화면 https://baporlab.github.io/admin 에 접속합니다.
2. 운영 책임자에게 받은 **아이디와 임시 비밀번호**로 로그인합니다.
3. 처음 로그인하면 앞으로 쓸 비밀번호를 새로 정합니다. 비밀번호를 잊으면 운영 책임자에게 다시 설정해 달라고 요청합니다.

왼쪽 메뉴와 홈페이지의 관계는 다음과 같습니다.

| 메뉴 | 홈페이지에서 보이는 곳 |
|---|---|
| 모집 공고 | Join us 페이지의 공고 |
| 뉴스 | 홈 화면 News |
| 논문 | Publications 페이지 (홈 화면 News에도 소식이 올라감) |
| 구성원 | Team 페이지 |
| 연구 소개 이미지 | Research 페이지의 그림 |
| 사이트 설정 | 홈 화면 사진·소개글, 구성원 순서, 연구 이미지 순서, 연락처, Join us 맨 위 안내 글 |

버튼 이름은 브라우저 언어를 따릅니다. 한국어 브라우저에서는 **새로 만들기**, **저장**, **삭제**, 영어 브라우저에서는 **New**, **Save**, **Delete**로 나옵니다.

### 1-2. 논문 올리기

가장 자주 하는 일입니다.

1. **논문** 메뉴에서 **새로 만들기**를 누릅니다.
2. **DOI** 칸에 논문의 DOI를 넣습니다. 예: `10.1007/s10877-026-01427-x`
   - `https://doi.org/...` 주소를 통째로 붙여 넣어도 됩니다. 칸에는 DOI만 남습니다.
   - 잠시 뒤 칸 아래에 "찾았습니다: 논문 제목"이 나오고 제목·저자·저널·게재일이 저절로 채워집니다.
   - "찾지 못했습니다"가 나오면 DOI를 다시 확인합니다.
3. (선택) **뉴스 제목**에 한글 요약을 씁니다. 예: `심음 기반 수액반응성 예측 논문 게재`. 비워 두면 논문 제목이 뉴스 제목이 됩니다.
4. **저장**을 누릅니다.

알아 둘 것:
- 제목·저자·저널·게재일은 비워 두어도 됩니다. 저장할 때 다시 채웁니다. 직접 쓴 값은 바꾸지 않습니다.
- 저장하면 논문 목록으로 돌아갑니다. 목록은 **게재일 순서**라서 예전 논문은 맨 위가 아니라 그 날짜 자리에 들어갑니다. 화면 위쪽 알림에 어느 자리인지 나옵니다. 맨 위에 없다고 다시 만들지 않습니다.
- "정보를 지금 가져오지 못했습니다"가 나오면 그대로 두면 됩니다. 홈페이지에 반영할 때 한 번 더 시도합니다.
- "Crossref에서 찾지 못한 DOI입니다"가 나오면(Crossref는 논문 정보를 모아 둔 곳입니다) DOI가 맞는지 확인하고, 맞으면 제목·저자·저널·게재일을 직접 입력합니다.
- 이미 올린 DOI를 다시 넣으면 "이 값은 다른 엔트리에서 사용 중입니다"가 나오고 저장되지 않습니다. 목록에서 그 논문을 열어 고치면 됩니다.
- **홈 뉴스에 표시**가 켜져 있으면 홈 화면 News에도 저절로 올라갑니다. 논문 소식은 뉴스 메뉴에 따로 쓰지 않습니다.

### 1-3. 뉴스 올리기

수상, 과제 선정, 입학, 발표 같은 소식입니다.

1. **뉴스** 메뉴에서 **새로 만들기**를 누릅니다.
2. 제목, 날짜, 분류(수상, 과제, 구성원, 발표, 기타 소식)를 넣습니다.
3. 필요하면 **관련 링크**(보도자료 등, 제목을 누르면 열림)와 **내용**을 넣습니다.
4. **저장**을 누릅니다.

### 1-4. 구성원

- **새 구성원:** **구성원** 메뉴에서 **새로 만들기**를 누르고 이름, 구분, 직책, 사진을 넣은 뒤 **저장**합니다.
  - 사진은 세로 사진(가로 3 : 세로 4)이 잘 맞습니다. 파일을 끌어다 놓으면 됩니다.
- **보이는 순서:** 순서 숫자는 넣지 않습니다. Team 페이지는 구분마다 직책 순(교수 → 박사후연구원·연구교수 → 박사과정 → 석사과정 → 학부생·인턴 → 연구원 → 행정)으로 저절로 정렬되고, 새 구성원은 같은 직책의 맨 끝에 나옵니다.
  - 같은 직책 안의 순서는 **사이트 설정 → 구성원 순서**에서 바꿉니다. 이름 줄의 손잡이를 끌어 옮긴 뒤 **저장**합니다.
  - 새 구성원의 자리를 바꾸려면 그 화면 맨 아래 **추가**로 넣은 뒤 끌어 옮깁니다.
  - 직책을 바꾸면(예: 석사과정 → 박사과정) 자리는 알아서 옮겨집니다.
- **졸업:** 지우지 말고 **구분**을 **졸업생 (Alumni)** 으로 바꿉니다. Team 페이지의 Alumni 목록으로 옮겨집니다.
- **퇴사:** 지우지 말고 맨 아래 **퇴사 (홈페이지에서 숨김)** 를 켜고 **저장**합니다. Team 페이지에서 빠지지만 정보와 사진은 그대로 남아, 끄면 다시 나옵니다. 홈페이지에서만 빠지고, 공개된 GitHub 저장소에는 정보와 사진 파일이 그대로 보입니다.
  - 퇴사한 분만 모아 보려면 구성원 목록의 필터에서 **퇴사한 분만**을 고릅니다. **구성원 순서**에 남아 있는 이름은 그대로 두어도 됩니다.

### 1-5. 모집 공고 (Join us)

- **올리기:** **모집 공고** 메뉴에서 **새로 만들기**를 누르고 제목을 적은 뒤 **저장**합니다. 나머지 칸은 필요한 것만 채웁니다.
  - **모집 분야:** 박사후연구원, 대학원생, 연구원, 인턴, 기타 중에서 고릅니다.
  - **마감일:** 비워 두면 "상시 모집"으로 나옵니다. 마감일 다음 날부터는 저절로 "마감된 공고"로 내려가므로 따로 손대지 않아도 됩니다.
  - **게시 시작일 (예약 게시):** 정한 날짜·시각(한국 시간)부터 공고가 나오게 하려면 넣습니다. 그 전에는 사이트 어디에도 나오지 않고, 시각이 지나면 1시간 안팎에 저절로 Join us에 나옵니다(GitHub 사정으로 조금 더 늦을 수 있음). 비워 두면 저장하고 몇 분 뒤 바로 나옵니다. 관리 화면 목록에서 예약한 공고는 제목 뒤에 "· 게시 시작 2027.01.05 09:00"처럼 보입니다.
  - **게시일:** 목록과 공고 페이지에 나오는 게시일은 게시 시작일, 없으면 공고를 처음 만든 날입니다.
  - **지원 방법·연락처:** 따로 칸이 없습니다. 내용에 직접 적습니다(예: "이력서를 abc@example.com 으로 보내 주세요").
  - **목록 요약:** Join us 목록에는 공고마다 분야·게시일·마감일·제목과 2~3줄 요약만 카드로 나오고, 카드를 누르면 내용 전체가 있는 공고 페이지가 열립니다. 요약 칸을 비워 두면 내용의 첫 문단을 잘라 씁니다.
  - **내용:** 제목은 따로 크게 나오므로 내용 맨 앞에 제목을 다시 적지 않아도 됩니다(적어도 한 번만 나옵니다).
- **고치기:** 목록에서 공고를 눌러 고친 뒤 **저장**합니다. 마감을 늦추려면 마감일만 바꿉니다.
- **내리기:** 공고를 열어 **홈페이지에 공개**를 끄고 저장합니다. 글은 남아 있어 나중에 다시 켤 수 있습니다. 아예 지우려면 공고를 열고 **삭제**를 누릅니다.
- 모집 중인 공고가 하나도 없으면 Join us 페이지에 "지금 모집 중인 공고가 없습니다"와 문의 연락처가 나옵니다.

### 1-6. 연구 이미지, 홈 화면, 연락처

- **연구 소개 이미지:** 이미지와 설명을 넣고 **저장**하면 Research 페이지 맨 끝에 나옵니다. 순서는 **사이트 설정 → 연구 이미지 순서**에서 손잡이를 끌어 바꾸고 **저장**합니다. 새 이미지의 자리를 바꾸려면 그 화면 맨 아래 **추가**로 넣은 뒤 끌어 옮깁니다.
- **사이트 설정 → 홈 화면:** 위쪽 사진 슬라이드, 연구실 이름, 한 줄 소개, 소개글을 고칩니다.
- **사이트 설정 → 연락처·채용 안내:** 주소, 대표 이메일, Join us 페이지 맨 위에 늘 보이는 안내 글을 고칩니다. 공고 자체는 **모집 공고** 메뉴에서 올립니다.

### 1-7. 반영이 안 될 때, 되돌리고 싶을 때

- **몇 분 기다린 뒤 새로 불러옵니다.** Mac은 `Cmd+Shift+R`, Windows는 `Ctrl+F5`를 누르면 저장된 옛 화면 대신 새로 불러옵니다.
- **그래도 안 바뀌면** 입력한 내용에 문제가 있을 수 있습니다. 이때 홈페이지는 이전 상태 그대로 있으므로 망가지지 않습니다.
  - 반영 기록 화면 https://github.com/baporlab/baporlab.github.io/actions 에서 빨간 X 표시가 붙은 줄을 누르면 원인이 한글로 나옵니다. 예: "게재일이 날짜가 아니거나 달력에 없는 날짜입니다"
  - 알려 준 칸을 고쳐 다시 저장합니다.
- **논문만 Publications 페이지에 안 보일 때:** 논문 정보를 가져오지 못한 것입니다. 다른 내용은 정상으로 반영됩니다. 반영 기록 화면에서 맨 위 줄을 누르면 어떤 논문이 왜 빠졌는지 나옵니다. DOI가 틀렸으면 고치고, 맞는데도 안 되면 제목·저자·저널·게재일을 직접 입력합니다.
- **끊어진 링크를 고쳐 달라는 연락을 받았을 때:** 홈페이지는 일주일에 한 번 글에 적힌 링크와 논문 DOI가 아직 열리는지 확인합니다. 끊어진 링크가 있으면 운영 책임자가 어느 글인지 알려 줍니다. 그 글을 열어 새 주소로 고치거나, 없어진 글이면 링크를 지웁니다.
- **잘못 고쳤을 때:** 모든 변경은 기록이 남아 있어 되돌릴 수 있습니다. 운영 책임자에게 언제 무엇을 고쳤는지 알려 주세요.

---

## 2부 운영 책임자용

관리 화면 로그인 서비스와 계정을 맡은 분이 봅니다. 비밀키와 서비스 주소 같은 값은 이 문서에 적지 않습니다.

### 2-1. 처음 한 번 하는 설정

홈페이지는 GitHub Pages에 올라가고, 관리 화면 로그인은 Cloudflare에 띄운 작은 서비스(Sveltia CMS Additions)가 처리합니다. 공식 안내: https://sveltiacms.app/en/docs/additions/setup

- **배포 방식:** 저장소 **Settings → Pages → Build and deployment → Source**는 **GitHub Actions**로 되어 있어야 합니다(설정 완료).
- **로그인 서비스 설치 순서:**
  1. 관리자 비밀키(`ADMIN_SECRET`)를 만듭니다. 터미널에서 `openssl rand -base64 32`를 실행해 나온 값을 바로 비밀번호 관리자에 넣습니다(2-3 참고).
  2. [Cloudflare 배포 버튼](https://deploy.workers.cloudflare.com/?url=https://github.com/sveltia/sveltia-cms-additions/tree/main/templates/cloudflare)으로 서비스를 올리고 `ADMIN_SECRET` 칸에 1번 값을 넣습니다. 설정용 저장소가 배포한 사람의 GitHub 계정에 복사됩니다.
  3. Cloudflare 대시보드 → **Workers & Pages** → 해당 서비스 → **Domains**에서 **Production URL**을 켜고, 그 주소를 [public/admin/config.yml](public/admin/config.yml)의 `base_url`에 넣습니다.
  4. 관리 화면에서 **Use Admin Secret**을 고르고 비밀키를 넣어 설정 마법사를 엽니다. 첫 관리자 계정을 만들고, GitHub App을 만들어 **Only select repositories → baporlab.github.io 하나만** 골라 설치합니다.

### 2-2. 계정 관리

관리자 계정으로 관리 화면에 로그인한 뒤 위쪽 **Administration → Users**에서 합니다.

- **작성자 추가:** **Add User**를 누르고 아이디(영문 소문자), 이름, 역할 **Editor**를 넣습니다. 화면에 나온 아이디와 임시 비밀번호를 본인에게 전합니다. 이메일이 있으면 **Email to** 버튼으로 보낼 수 있습니다.
- **관리자 추가:** 같은 방법으로 역할을 **Admin**으로 고르거나, 기존 사용자를 **Edit User**에서 Admin으로 바꿉니다.
- **그만두는 사람:** 지우지 말고 **Disable User**로 비활성화합니다. 그 사람의 수정 권한이 바로 없어집니다. 자기 계정은 비활성화할 수 없고, 관리자는 늘 한 명 이상 있어야 합니다.
- **비밀번호를 잊은 사람:** 그 사용자를 열어 비밀번호를 다시 정해 줍니다.

### 2-3. 끊기지 않게 하기

로그인 서비스의 사용자 정보와 관리자 비밀키가 한 사람에게만 있으면, 그 사람이 자리를 비울 때 관리 화면 전체를 쓸 수 없게 됩니다. 다음을 지켜 주세요.

- **관리자 계정을 두 명 이상** 둡니다. 한 명이 잠기거나 그만둬도 다른 관리자가 계정을 관리할 수 있습니다.
- **관리자 비밀키는 두 사람이 열 수 있는 곳**(연구실 공용 비밀번호 관리자 등)에 보관하고, 어디에 두었는지 이 문서 밖의 인수인계 문서에 적어 둡니다. 관리자 계정이 모두 잠겨도 이 키로 설정 마법사를 열어 관리자를 다시 만들 수 있습니다. 키 값 자체는 메일·메신저·저장소에 적지 않습니다.
- **Cloudflare와 GitHub 계정**에 2단계 인증을 켜고, Cloudflare 계정에 접근할 수 있는 사람도 두 명 이상 둡니다.
- **반영 실패를 살필 사람**을 정합니다. GitHub는 실패 메일을 실행을 일으킨 계정에만 보내는데, 관리 화면에서 저장한 내용은 GitHub App 이름으로 올라가서 반영이 실패해도 작성자에게 메일이 가지 않습니다. 정한 사람이 1-7의 반영 기록 화면을 정기적으로(예: 매주) 봅니다.
- **담당자가 바뀔 때 점검표:** 새 관리자 계정 만들기 → 비밀키 보관 위치 넘기기 → Cloudflare·GitHub 권한 넘기기 → 떠나는 사람 계정 비활성화 → 새 사람이 로그인해 저장 한 번 해 보기.

### 2-4. 정기 점검

- 관리 화면 **Administration**에 로그인 서비스의 새 버전 알림이 뜨면 업데이트합니다. 배포한 사람 계정의 설정용 저장소에 업데이트 요청(Dependabot PR)이 오면 병합합니다.
- 관리 화면 **Administration → GitHub** 항목의 경고가 없는지 봅니다(기본 브랜치 강제 덮어쓰기·삭제 막기 규칙 등).
- 매주 링크 검사(**Check external links**) 결과를 반영 기록 화면에서 보고, 실패면 1-7처럼 작성자에게 알립니다. 저장소에 60일 동안 변경이 없으면 GitHub가 정기 검사를 멈추므로, 그때는 반영 기록 화면에서 다시 켭니다.
- **공고 예약 게시도 같은 이유로 멈출 수 있습니다.** 매시간 도는 예약 실행(**Build & deploy site**의 schedule)도 저장소에 60일 동안 커밋이 없으면 GitHub이 멈춥니다(관리 화면에서 글을 저장하면 커밋이므로 평소에는 멈추지 않음). 멈추면 GitHub 저장소 **Actions → Build & deploy site**에 노란 알림과 **Enable workflow** 단추가 나오니 눌러서 다시 켭니다. 켜기 전에 게시 시작일이 지난 공고가 있으면 같은 화면의 **Run workflow**로 한 번 배포하면 바로 나옵니다.


### 2-5. 방문 통계 (Google Analytics)

사이트 방문 통계는 Google Analytics 4(GA4)로 봅니다. 통계 화면: https://analytics.google.com

- **지금 상태:** 측정 ID를 넣어 켜 두었습니다(2026-12-22). 아래 "처음 켜기"는 속성을 새로 만들 때만 합니다.
- **처음 켜기:** GA4에서 속성과 웹 스트림(주소 `https://baporlab.github.io`)을 만들고 측정 ID(`G-`로 시작)를 받아 개발자에게 넘깁니다. 개발자가 [src/lib/analytics.mjs](src/lib/analytics.mjs)의 `GA_MEASUREMENT_ID` 한 줄에 넣어 배포하면, 그다음 배포부터 모든 공개 페이지에 추적 코드가 들어갑니다. 값을 비우면 추적 코드와 페이지 맨 아래 안내 문구가 함께 사라집니다.
- **들어가는 곳:** 공개 페이지(Home, Team, Research, Publications, News, Join us와 공고 페이지, 없는 주소로 들어왔을 때 나오는 404 페이지)만입니다. 관리 화면(`/admin`), 개발용 관리 화면, 개발자 컴퓨터에서 만든 사이트에는 넣지 않으므로 시험하느라 연 화면은 통계에 잡히지 않습니다.
- **안내 문구:** 공개 페이지 맨 아래(footer)에 Google Analytics를 쓴다는 영문 한 줄이 나옵니다. 문구는 [src/layouts/Base.astro](src/layouts/Base.astro)에 있고, 동의를 묻는 창은 두지 않습니다.
- **개인정보:** GA4는 IP 주소를 저장하지 않습니다. 광고용 Google 신호와 광고 맞춤 설정은 코드에서 끄고, GA4 관리 화면의 **데이터 수집**에서도 Google 신호를 켜지 않습니다. 데이터 보관 기간은 **관리 → 데이터 설정 → 데이터 보관**에서 정합니다(기본 2개월). 쿠키로 방문을 세므로, 연구실·병원 개인정보 안내에 적어야 하는지 운영 책임자가 확인합니다.
- **권한:** 통계를 볼 사람은 GA4 **관리 → 속성 액세스 관리**에서 "뷰어"로 더합니다. 관리자 권한은 운영 책임자만 둡니다. 담당자가 바뀌면 2-3 점검표와 함께 이 권한도 넘깁니다.
- **확인:** 배포 뒤 GA4 **보고서 → 실시간**을 연 채 사이트를 열면 1분 안에 방문 1이 보입니다. 광고 차단 프로그램을 켠 브라우저는 잡히지 않습니다.

---

## 3부 개발자용

[Astro](https://astro.build) 정적 사이트 + [Sveltia CMS](https://github.com/sveltia/sveltia-cms)(`/admin`) + GitHub Actions → GitHub Pages. 코드를 고칠 때 지킬 규칙(함께 고칠 파일, 테스트 쓰는 법, 커밋)은 [AGENTS.md](AGENTS.md)에 있습니다.

### 3-1. 구성과 폴더

```
src/content/                 내용 (관리 화면이 저장, 요청 없이 고치지 않음)
  publications/*.yml         논문 (DOI만 있으면 저장 때·배포 때 나머지를 채움)
  news/*.md                  뉴스 (논문 뉴스는 publications의 news: true로 자동 생성)
  openings/*.md              모집 공고 (없으면 폴더도 없음)
  members/*.yml              구성원
  research/*.yml             연구 이미지
  settings/home.yml          홈 화면 (슬라이드, 소개글)
  settings/site.yml          사이트 이름, 연락처, Join us 맨 위 안내 글
  settings/team.yml          구성원 순서 (같은 직책 안의 순서, 구성원 파일 이름 목록)
  settings/research_order.yml 연구 이미지 순서 (연구 이미지 파일 이름 목록)
src/assets/images/           이미지 원본 (team, research, slider, logo, uploads). 관리 화면이 여기에 올림
src/lib/rules.mjs            함께 쓰는 규칙 (DOI 정리, 뉴스 분류, 구성원 구분·직책 순서, 연구 이미지 순서, 모집 마감, 이미지 주소)
src/lib/seo.mjs              검색·공유 정보 (설명 문구, sitemap·robots.txt, 구조화 데이터, 언어 표시)
src/lib/openings.mjs         모집 공고 본문 다듬기 (목록 요약, 같은 제목 줄 빼기, 한글에 붙은 굵게)
src/lib/dev-content.mjs      시험용 내용 파일(-dev) 규칙
src/lib/analytics.mjs        방문 통계(Google Analytics) 측정 ID, 추적 코드를 넣는 조건, 안내 문구를 보이는 조건
src/content.schemas.ts       내용 파일의 틀
public/admin/                관리 화면 (config.yml에 입력 칸 정의)
  doi-autofill.js            논문 입력 돕기 (DOI 미리 찾기·빈 칸 채우기, 저장 때 채우기, 저장 뒤 알림)
  crossref.js                Crossref 응답 → 논문 칸 규칙 (관리 화면과 fill-doi가 함께 씀)
workers/news-summary/        뉴스 링크 요약 서버 (Cloudflare Worker, 따로 배포. 3-5)
scripts/fill-doi.mjs         배포 때 DOI로 빈 칸 채우기
scripts/check-content.mjs    빌드 전 입력 검사 (오류는 배포를 막고, 나머지는 경고)
scripts/check-links.mjs      외부 링크·DOI 확인 (매주)
scripts/scheduled-openings.mjs  공고 예약 게시: 다시 빌드할 때인지 판단 (매시간)
scripts/dev-admin.mjs        개발용 관리 화면 (/admin-dev/, 개발 서버에서만)
scripts/unused-images.mjs    빌드 뒤 배포본에서 쓰지 않는 이미지 원본 지우기
tests/                       테스트 (3-3)
.github/workflows/           deploy.yml (배포), links.yml (링크 검사)
.githooks/pre-push           푸시 전 점검
.nvmrc, .npmrc               Node 버전과 버전이 다르면 설치를 멈추는 설정
```

### 3-2. 로컬 실행과 개발용 관리 화면

```bash
npm ci             # package-lock.json 그대로 설치
npm run hooks      # 푸시 전 점검 켜기 (한 번만)
npm run dev        # http://localhost:4321 (개발용 관리 화면은 /admin-dev/)
npm run build      # 콘텐츠 검사 + 빌드 (dist/)
npm run preview    # 빌드 결과를 배포와 같은 모습으로 보기
npm run fill-doi   # DOI 자동 입력만 실행
```

Node는 [.nvmrc](.nvmrc)의 판을 씁니다(`nvm use`). `package.json`의 `engines`와 [.npmrc](.npmrc)의 `engine-strict` 때문에 맞지 않는 Node에서는 설치가 멈춥니다.

**개발용 관리 화면**은 로그인 없이 내 컴퓨터의 파일만 고칩니다.
1. `npm run dev`를 켜고 Chrome이나 Edge로 http://localhost:4321/admin-dev/ 를 엽니다. Safari·Firefox는 폴더에 쓰는 기능이 없어 안 됩니다.
2. **로컬 저장소로 작업**을 누르고 이 저장소의 맨 위 폴더(`.git`이 있는 곳)를 고른 뒤 쓰기를 허용합니다.
3. 저장하면 작업 폴더의 파일이 바로 바뀝니다. 여기서 **새로 만든 글은 파일 이름 끝에 `-dev`가 붙어** git에 올라가지 않습니다. 이미 있던 글을 고쳤다면 `git status`로 확인하고 커밋하기 전에 되돌립니다.

- 실제 관리 화면과 같은 [public/admin/config.yml](public/admin/config.yml)을 쓰고 저장소 연결 부분만 바꿔 내려 줍니다([scripts/dev-admin.mjs](scripts/dev-admin.mjs)). GitHub에는 접속하지 못하게 막혀 있어 커밋·푸시는 하지 않습니다.
- 개발 서버에서만 열리고 배포본에는 들어가지 않습니다.
- 개발 서버의 `/admin/`(실제 관리 화면)에서는 로그인하지 않습니다. 로그인하면 실제 저장소 `master`에 저장되어 바로 배포됩니다.

**시험용 내용 파일(`-dev`)**: `src/content/` 안의 파일 이름 끝(확장자 바로 앞)이 `-dev`이면(예: `openings/test-intern-closed-dev.md`, `publications/10.3390-xxx-dev.yml`) `.gitignore`(`src/content/**/*-dev.*`)로 git에 올라가지 않습니다. `npm run dev`, `npm run build`, 개발용 관리 화면에서는 보이고, `npm run verify`(푸시 전 점검 포함)는 `HIDE_DEV_CONTENT=1`로 이 파일들을 빼고 점검하므로 결과가 GitHub과 같습니다. 규칙은 [src/lib/dev-content.mjs](src/lib/dev-content.mjs) 한 곳에 있습니다. 사진 같은 올린 파일(`src/assets/images/`)에는 이 규칙이 없으니 시험으로 올린 사진은 직접 지웁니다.

### 3-3. 검사와 테스트

```bash
npm run verify     # 아래 네 가지를 차례로 실행 (푸시 전 점검도 이것을 돌림)
npm run lint       # 코드 검사 (ESLint)
npm run typecheck  # 타입 검사 (astro check)
npm run build      # 콘텐츠 검사 + 빌드
npm test           # 테스트 전체
npm run test:code  # 코드 테스트만 (tests/ 바로 아래)
npm run test:live  # 실제 내용 테스트만 (tests/live/)
node --test tests/fill-doi.test.mjs   # 파일 하나만
```

테스트는 두 묶음입니다.
- **코드 테스트** (`tests/*.test.mjs`): 시험용 내용을 만들어 쓰므로 실제 내용이 바뀌어도 결과가 같습니다. 실패하면 배포를 막습니다.
- **실제 내용 테스트** (`tests/live/`): 지금 `src/content/`로 만든 페이지를 확인합니다. 내 컴퓨터와 PR에서는 실패로 처리하지만 `master`에서는 실패해도 배포를 계속하고 기록에만 남깁니다. 담당자가 저장한 내용 때문에 사이트 갱신이 막히지 않게 하려는 것입니다.

| 파일 (`tests/`) | 확인하는 것 |
|---|---|
| `rules.test.mjs` | 함께 쓰는 규칙: DOI 정리, 뉴스 분류, 구성원·연구 이미지 순서, 이미지 주소 |
| `content-schema.test.mjs` | 내용 파일의 틀 |
| `cms-config.test.mjs` | 관리 화면 설정이 규칙·틀·이미지 폴더와 맞는지 |
| `check-content.test.mjs` | 빌드 전 검사가 무엇을 막고 무엇을 경고만 하는지 |
| `fill-doi.test.mjs`, `fill-doi-crossref.test.mjs` | 배포 때 DOI 자동 입력 (가짜 Crossref 서버) |
| `crossref.test.mjs` | 관리 화면 논문 입력 돕기 (가짜 응답) |
| `news-summary.test.mjs` | 뉴스 링크 요약 서버 (가짜 GitHub·기사·Claude) |
| `pages-content.test.mjs` | 시험용 내용을 넣었을 때 페이지가 맞게 바뀌는지 |
| `unused-images.test.mjs` | 배포본에서 쓰지 않는 이미지만 지우고 쓰는 이미지는 남기는지 |
| `openings.test.mjs` | 모집 공고와 마감 판정 |
| `analytics.test.mjs` | 방문 통계 추적 코드가 배포 빌드의 공개 페이지에만 들어가고 관리 화면·내 컴퓨터 빌드에는 없는지, footer 안내 문구가 측정 ID가 있을 때만 나오는지 |
| `scheduled-openings.test.mjs` | 공고 예약 게시: 게시 시작일 전 공고가 빌드 결과에 없는지, 예약 실행이 다시 빌드할 때를 맞게 고르는지, 게시일 |
| `seo.test.mjs` | 검색·공유 정보 |
| `dev-admin.test.mjs` | 개발용 관리 화면이 GitHub에 닿지 않고 배포본에 안 들어가는지 |
| `dev-content.test.mjs` | 시험용 내용 파일(`-dev`)이 git·verify에서 빠지고 내 컴퓨터 빌드에는 보이는지 |
| `check-links.test.mjs` | 외부 링크 검사 (가짜 응답) |
| `workflow.test.mjs` | 워크플로 조건 (master만 배포, 권한, 캐시, Actions 고정, Node 판) |
| `git-hook.test.mjs` | 푸시 전 점검 |
| `deps.test.mjs` | 의존성 덮어쓰기 |
| `docs.test.mjs` | AGENTS.md에 적은 파일·명령이 실제로 있는지 |
| `live/pages.test.mjs`, `live/content.test.mjs` | 실제 내용으로 만든 페이지와 내용 검사 |

**푸시 전 점검:** `npm run hooks`를 한 번 실행해 두면 `git push` 할 때마다 `npm run verify`가 먼저 돌고, 실패하면 푸시되지 않습니다([.githooks/pre-push](.githooks/pre-push)). `master` 푸시도 같은 점검을 거칩니다. 끄기: `git config --unset core.hooksPath`, 한 번만 건너뛰기: `git push --no-verify`. 관리 화면과 봇이 GitHub에서 하는 저장에는 영향이 없습니다.

### 3-4. 배포와 워크플로

`master`에 푸시하면 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)이 다음 순서로 돕니다. PR에서는 2~5번만 돌립니다.
1. DOI 자동 입력, 바뀐 것이 있으면 봇이 커밋
2. 콘텐츠 검사
3. 빌드 (사진 WebP 변환 결과는 지난 실행의 캐시를 받아 바뀐 사진만 새로 만듦)
4. 코드 검사 (lint, 타입, 코드 테스트)
5. 실제 내용 테스트 (`master`에서는 실패해도 계속)
6. GitHub Pages 배포

2~4번에서 실패하면 배포하지 않고 기존 사이트를 그대로 둡니다.

- **예약 게시(매시간):** 같은 워크플로가 매시간 17분(cron `17 * * * *`, UTC·한국 시간 모두 매시 17분, 몰리는 정각을 피함)에도 돕니다. 먼저 `due` 작업이 설치 없이 [scripts/scheduled-openings.mjs](scripts/scheduled-openings.mjs)를 돌려, 게시 시작일이 지난 공고 중 실제 사이트 `sitemap.xml`에 아직 없는 것이 있을 때만 `build=true`를 내고 위 1~6번을 돌립니다(sitemap을 못 읽어도 빌드). 할 일이 없으면 1분 안에 끝나고 배포하지 않습니다. 공개 저장소라 Actions 시간은 들지 않습니다. 하루 한 번이면 최대 하루를 기다려야 해서, 늦어도 1시간 남짓이면 보이도록 매시간으로 정했습니다. **저장소에 60일 동안 커밋이 없으면 GitHub이 예약 실행을 멈춥니다**(2-4). 로컬 확인: `node scripts/scheduled-openings.mjs`.

- **외부 링크 검사:** [.github/workflows/links.yml](.github/workflows/links.yml)이 매주 월요일 아침(한국 시간)과 직접 실행할 때 내용에 적힌 외부 링크와 논문 DOI를 확인합니다. 끊긴 것이 있으면 실행이 실패로 표시되고 Summary에 주소와 파일이 나옵니다. 403·429는 경고만 합니다. 로컬: `npm run check-links`.
- **Actions 고정:** 워크플로의 `uses:`는 태그 대신 커밋 SHA로 적고 뒤에 판을 주석으로 답니다(`tests/workflow.test.mjs`가 검사). 태그가 옮겨져도 쓰기 권한이 있는 작업에서 모르는 코드가 돌지 않게 하려는 것입니다.
- **권한:** 빌드 작업은 읽기 권한만 갖고, 저장소에 쓰는 것은 `master`에서만 도는 DOI 자동 입력 작업뿐입니다.

### 3-5. 기능별 설명

- **논문 정보 자동 입력:** 두 번 채웁니다. 관리 화면에서는 [public/admin/doi-autofill.js](public/admin/doi-autofill.js)가 DOI 입력을 멈추면 Crossref에서 미리 찾아 빈 칸을 채우고, 저장 직전(`preSave`)에도 빈 칸만 채웁니다(실패해도 저장). 거기서 못 채운 칸은 배포 때 `scripts/fill-doi.mjs`가 채웁니다. 응답을 칸으로 바꾸는 규칙은 `public/admin/crossref.js` 하나를 둘이 함께 씁니다.
  - CMS에는 다른 칸을 채우는 공개 방법이 없어, 입력 칸(`section[data-key-path="…"]`)에 값과 입력 이벤트를 보냅니다. CMS를 올려 칸 모양이 바뀌면 미리 채우기만 멈추고 저장 때 채우기는 그대로 됩니다. 커스텀 위젯은 같은 DOI 막기(`unique`)가 빠지고 등록이 깨지면 관리 화면 전체가 멈춰 쓰지 않았습니다.
  - 같은 DOI는 관리 화면이 글자가 똑같을 때 막고, 주소 형태나 대소문자만 다른 중복은 빌드 검사가 경고하며 사이트에는 하나만 보입니다(`uniqueByDoi`).
- **뉴스 링크 요약 (지금은 쓰지 않음):** 관리 화면의 [링크로 제목·내용 채우기] 버튼은 2026-12-21에 뺐고, 요약 서버 코드([workers/news-summary/](workers/news-summary/))만 남아 있습니다. 서버는 기사 주소와 관리 화면의 로그인 토큰을 받아 허용한 출처인지, 토큰이 이 저장소에 쓸 수 있는지 GitHub에 묻고, 기사를 가져와 본문만 뽑아 Claude(`claude-haiku-5-5`)로 제목·내용을 만듭니다.
  - 배포(이 폴더의 파일만 올라가고 사이트 배포와 따로 돕니다):

    ```bash
    cd workers/news-summary
    npm ci
    npx wrangler login                         # 브라우저에서 Cloudflare 계정 승인
    npx wrangler secret put ANTHROPIC_API_KEY  # 키를 붙여 넣음 (화면에 보이지 않음)
    npx wrangler deploy
    ```

    허용 출처와 저장소 이름은 `wrangler.jsonc`의 `vars`에 있습니다. 같은 IP에서 1분에 10번까지만 받고(`ratelimits`), 기록에는 오류만 남기고 요청 머리글(로그인 토큰)은 남기지 않습니다. 기록 보기: `npx wrangler tail`. 키 바꾸기: `secret put`을 다시 실행합니다.
- **모집 공고 마감:** 사이트는 저장할 때만 새로 만들어지므로 두 번 나눕니다. 빌드할 때 그날(한국 시간) 기준으로 나누고, 방문자가 페이지를 열 때 [src/pages/vacancies.astro](src/pages/vacancies.astro)의 스크립트가 지난 공고를 "마감된 공고"로 내립니다. 규칙은 `rules.mjs`의 `isClosed`, `todayInKorea`.
- **모집 공고 예약 게시:** 게시 시작일(`publish_at`, 관리 화면이 `2027-01-05T09:00+09:00`처럼 저장, 시간대가 없으면 한국 시간)이 빌드하는 순간보다 뒤인 공고는 `getOpenings`가 빼므로 목록·상세·sitemap 어디에도 생기지 않습니다. 시작일이 되면 위 3-4의 예약 실행이 다시 빌드합니다. 규칙은 `rules.mjs`의 `parsePublishAt`·`isScheduled`·`postedDate`(게시일: 게시 시작일, 없으면 파일 이름 앞 날짜), 입력 검사는 모양이 틀린 값을 막고 마감일보다 늦으면 경고합니다. 마감과 달리 방문자 화면의 스크립트로는 보이게 할 수 없습니다(빌드에 없는 공고이므로).
- **모집 공고 카드와 상세 페이지:** 목록([src/components/OpeningItem.astro](src/components/OpeningItem.astro))은 카드에 분야·마감일·제목·요약만 보이고, 공개한 공고마다 상세 페이지 `/vacancies/<파일 이름>/`([src/pages/vacancies/[id].astro](src/pages/vacancies/[id].astro))를 만듭니다. 마감된 공고의 상세 페이지는 "마감된 공고"를 보이고, 빌드 뒤 마감일이 지나면 페이지의 스크립트가 같은 일을 합니다. 본문은 다른 글(`.prose` 760px)과 달리 헤더와 같은 폭으로 씁니다. 지원 방법·연락처 칸(`apply`)은 2026-12-21에 관리 화면에서 뺐고, 예전 파일에 값이 남아 있어도 틀은 받기만 하고 사이트에는 나오지 않습니다(입력 검사도 경고하지 않음). 본문 다듬기 규칙은 [src/lib/openings.mjs](src/lib/openings.mjs): 맨 앞 제목 줄이 공고 제목과 같으면 빼고(`stripTitleHeading`), 한글에 붙은 `**굵게**`를 `<strong>`으로 바꾸고(`fixCjkStrong`, 마크다운 규칙상 `**…)**에서`는 굵게로 읽히지 않음), 요약은 요약 칸 → 본문 첫 문단 순으로 160자까지(`openingSummary`).
- **검색·공유 정보:** 문구와 규칙은 `src/lib/seo.mjs` 한 곳에 있고 모든 페이지의 머리(`src/layouts/Base.astro`)가 씁니다. sitemap은 `src/pages/`에서 저절로 만들어지고 404와 관리 화면은 빠집니다. 관리 화면은 robots.txt로 막지 않고 `noindex`로 뺍니다. 페이지 설명은 내용에서 읽어 만들므로 내용이 바뀌면 함께 바뀝니다. 공유 그림은 `src/assets/images/logo/lab-logo.jpg`. 새 페이지는 `<Base title="…" description="…">`으로 넘깁니다.
- **이미지:** 원본은 `src/assets/images/`에 두고 줄이지 않습니다. 내용 파일에는 `/images/team/kim.jpg`처럼 적고(관리 화면이 이렇게 저장), 빌드할 때 크기별 WebP를 만듭니다([src/components/Photo.astro](src/components/Photo.astro), [src/lib/images.ts](src/lib/images.ts)). 페이지에는 `<img>` 대신 `<Photo>`를 씁니다.
- **순서 목록:** 구성원(`settings/team.yml`)과 연구 이미지(`settings/research_order.yml`)는 파일 이름 목록으로 순서를 정하고, 목록에 없는 새 항목은 끝에 붙습니다(`sortMembers`, `sortResearch`).

### 3-6. 유지보수 방법

- **관리 화면(CMS) 판 올리기:** [public/admin/index.html](public/admin/index.html)이 unpkg의 정해진 판을 `integrity`와 함께 불러옵니다. 판을 올릴 때는 주소의 판과 `integrity`를 함께 바꿉니다. 판을 빼거나 `@latest`를 쓰지 않습니다(`tests/cms-config.test.mjs`가 검사).

  ```bash
  V=<올릴 판>
  curl -sL "https://unpkg.com/@sveltia/cms@$V/dist/sveltia-cms.js" | openssl dgst -sha384 -binary | openssl base64 -A
  # 출력 앞에 sha384- 를 붙여 integrity에 넣습니다.
  ```

  올린 뒤 개발용 관리 화면에서 확인합니다: DOI를 넣으면 "찾았습니다"와 빈 칸 채우기, 저장 때 채우기와 "저장했습니다" 알림, 이미 있는 DOI를 주소째 넣으면 저장이 막히는지, 구성원·연구 이미지 순서 끌기와 저장, 사진 올리기.
- **뉴스 요약 서버 의존성:** `workers/news-summary/package.json`의 `@anthropic-ai/sdk`·`wrangler`는 Dependabot 대상이 아닙니다. 가끔 판을 올리고 `npm install` 뒤 다시 배포합니다.
- **Node 판:** [.nvmrc](.nvmrc)(개발·배포 공통)와 `package.json`의 `engines`를 함께 바꿉니다. `engines` 최소판은 설치되는 모든 의존성의 Node 요구를 만족해야 합니다(`tests/workflow.test.mjs`가 검사).
- **의존성:** 새 판은 Dependabot이 매주 PR로 알립니다. `package.json`의 `overrides`는 보안 수정판을 강제로 쓰려고 둔 것으로, 상위 패키지가 고쳐진 판을 직접 쓰게 되면 지웁니다(`npm audit`, `tests/deps.test.mjs`).
- **Actions 판 올리기:** `git ls-remote --tags https://github.com/actions/checkout.git`처럼 새 태그의 SHA를 찾아 워크플로의 SHA와 판 주석을 함께 바꿉니다.
