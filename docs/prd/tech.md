# tech — CareerPage 기술·실행

## 구성
| 기술 | 고른 이유 | 쓰는 곳·단계 | 바꾼다면(대안 · 고칠 파일) |
|---|---|---|---|
| Vanilla HTML5 · CSS3 · ES2020+ JavaScript | 서비스 기준 배포 형태 "공개 웹 정적 사이트, 로그인 없음" · 판단표 화면 "웹, 정적 콘텐츠(로그인 없음)". 두 언어지만 판단표 "두 언어 이상 → next-intl" 대신 언어별 JSON(`portfolio.json` · `portfolio.ko.json`)을 `main.js`가 바꿔 읽는다 — 프레임워크 금지([site-02](site.md#site-02)) | 화면 전부 · `index.html` · `assets/js/main.js` · `assets/css/style.css` | 로그인 · 개인화가 생기면 판단표 화면 다음 행 Next.js App Router · React 19 · Tailwind v4(+ next-intl) · 위 세 파일 전부와 `deploy.yml` 조립 단계 |
| YAML (`data/career/*.yaml`) | 서비스 기준 데이터 양 목표 "YAML 1 MB 이하" · 판단표 DB 해당 없음 — 데이터가 작고 고치는 사람이 하나라 DB 없이 파일 정본 하나로 빌드 때 JSON · LaTeX를 만든다 | 데이터 입력 | JSON 직접 편집 · `scripts/yaml-to-json.js` · `scripts/yaml-to-latex.js` |
| Node.js 20 + `js-yaml` 4 (유일한 npm 의존성) | 서비스 기준 백그라운드 작업 "없음, 푸시 때 빌드" — YAML을 JSON · LaTeX로 바꾸는 빌드 스크립트. 판단표 공통 "패키지는 pnpm"과 달리 npm(`package-lock.json` · CI `npm ci`) — 의존성 하나라 바꿀 이득이 적다 (추정) | 개발 PC와 CI 빌드 · `scripts/*.js` | 다른 YAML 변환기 · `scripts/yaml-to-*.js` · `package.json` |
| XeLaTeX (`xu-cheng/latex-action@v3`) | 서비스 기준 데이터 양 "이력서 PDF 4개" · 판단표 층 없음 — `latex/fonts/` 글꼴로 영·한 이력서 PDF를 만든다 | CI 빌드 · `latex/` | 다른 PDF 생성기 · `latex/` 전부 · `scripts/yaml-to-latex.js` |
| GitHub Pages + GitHub Actions | 서비스 기준 배포 형태 "공개 웹 정적 사이트" · 한계 "월 전송량 100 GB" · 판단표 배포 "정적 · ISR 위주 → Cloudflare Pages"와 다르다 — 저장소 · 빌드(Actions) · 호스팅이 한곳이라 `main` 푸시 하나로 배포된다 (추정). 판단표 백그라운드 작업 "필요 없음" | 배포 · `.github/workflows/deploy.yml` | 한계(월 전송량)를 넘으면 판단표 기본 Cloudflare Pages, 서버 기능이 늘 필요하면 Vercel · `deploy.yml` · `CNAME` · DNS 레코드 |
| GoDaddy DNS | 서비스 기준 배포 형태 "공개 웹, https://jehun-lee.work" · 판단표 층 없음 — 도메인을 산 곳에서 관리한다 (추정) | 주소 · `CNAME` | Cloudflare DNS(방문 분석 [ops-01](ops.md#ops-01)이 앞에 둔다) · DNS 레코드 |
| Pretendard 글꼴(jsdelivr CDN) | 서비스 기준 사용 환경 "영·한 두 언어 브라우저" · 판단표 화면 정적 행 안의 글꼴. [site-02](site.md#site-02)는 외부 의존을 Google Fonts로 적지만 실제는 jsdelivr의 Pretendard — 한글 글꼴이 필요해서 (추정) | `index.html` `<link>` | 다른 웹 글꼴 · `index.html` · `assets/css/style.css` |
| Cloudflare Web Analytics | 서비스 기준 지금 · 목표 방문 수 "[ops-01](ops.md#ops-01) 전이라 못 잼"을 잰다 — 쿠키 · 개인정보 · 코드 없이 방문 수 | 방문 분석 | 다른 방문 분석 · DNS 프록시 설정 |
| Rust · Axum 0.8 · sqlx 0.9 · Postgres (컨테이너) | 판단표 서버 "API → Axum" · DB "웹 → Postgres + sqlx" · 실행 때 Node·GC 없음 · 호스트 SDK 없이 이미지 하나라 호스트를 바꿔도 설정 값만 바뀐다 ([ops-07](ops.md#ops-07)) | 체류 수집 · `server/` | 다른 컨테이너 호스트 · DB = 설정 값만 · 다른 수집처 = `assets/js/analytics.js` · `server/` |

- 대상 플랫폼: ES2020+를 돌리는 데스크톱 · 모바일 브라우저. 최소 버전: [미정].
- 런타임 버전 파일: 없음. CI Node 버전은 `.github/workflows/deploy.yml`의 `node-version: 20`.
- 외부 의존은 글꼴만 허용, 외부 JS · CSS 라이브러리 금지([site-02](site.md#site-02), [common/coding.md](../common/coding.md)). 파일 지도는 [contributing.md](../contributing.md).

## 외부 연동
- GitHub Pages · GoDaddy DNS: [deploy.md](../deploy.md).
- 외부 서비스마다 부르는 파일은 하나: 수집 서버 → `assets/js/analytics.js` · Postgres → `server/src/main.rs` · Pretendard CDN → `index.html`. Web Analytics는 Cloudflare 프록시가 넣어 코드가 없다.
- 수집 서버 규칙 · 저장 항목: [common/analytics.md](../common/analytics.md).

## 권한·보안
- 로그인 없음. 손님은 공개 경력 정보만 본다. 클라이언트 JS에 API 키 없음. 상세는 [deploy.md](../deploy.md) Security.
- 수집 서버 DB 역할 `collector`: `dwell`에 INSERT만(행 보안 정책), 읽기 · 표 변경 불가. 표 변경은 관리 역할로 `server/migrations/`.
- 원격 DB 주소는 `sslmode=require` 이상이어야 시작한다.

## 설정
- 수집 서버: 환경 변수 `PORT` · `DATABASE_URL`(비밀) · `ALLOWED_ORIGIN` — 이름은 루트 `.env.example`, 읽는 곳은 `server/src/settings.rs`뿐. 빠지거나 틀리면 시작하지 않는다.
- 체류 수집 주소는 `assets/js/analytics.js`의 `COLLECTOR_URL`(비면 아무것도 보내지 않음).

## 실행·시험·배포
- 명령 · 흐름: [pipeline.md](../pipeline.md). 배포 점검표 · DNS: [deploy.md](../deploy.md).
- 운영 주소: https://jehun-lee.work.
- 수집 서버 시험: 로컬 Postgres(예: `docker run -e POSTGRES_PASSWORD=… -p 127.0.0.1:5432:5432 postgres:16-alpine`) → `server/`에서 `DATABASE_URL=postgres://postgres:…@127.0.0.1/postgres cargo test` (`#[sqlx::test]`가 시험 DB를 만들고 지움). `cargo clippy -- -D warnings` · `cargo fmt --check`. 쿼리를 바꾸면 `SQLX_OFFLINE_DIR=.sqlx`로 `.sqlx/` 다시 만듦. CI: `.github/workflows/server.yml`(`server/`가 바뀔 때 같은 세 검사, Postgres 서비스 컨테이너).
- 수집 서버 배포: `server/Dockerfile` 이미지를 컨테이너 호스트에 — 사람 ([user-actions.md](../user-actions.md)).

## 로깅
- 수집 서버: 표준 출력에 JSON 한 줄(`ts` · `level` · `source` · `event` · `msg`) — 시작, 설정 오류, DB 쓰기 실패만. 요청 로그 없음.
- `op_runs` 표 · `tracing` 없음: 경로 하나짜리 비콘이라 요청마다 실행 기록을 쓰면 DB 쓰기가 두 배가 된다.
