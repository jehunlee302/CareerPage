# CareerPage 요구사항 (PRD)

목표: 이제훈(Jehun Lee)의 경력·연구·철학을 한 페이지로 보여 주는 데이터 기반 정적 포트폴리오 (https://jehun-lee.work). YAML 한 곳(SSOT)만 고치면 사이트가 갱신된다.

한 줄 = L4 묶음 = 검사 하나. ID 앞부분 = 영역 = `prd/<area>.md`. 상태: todo | dev | done (`feat/<id>-*` 브랜치가 있으면 dev로도 표시). 사람이 할 일은 [user-actions.md](user-actions.md).

## 지금 진행 중

- ops-06 — `feat/do-05-ko-prd`: 문서를 do-01/do-05 구조(PRD.md·prd/·INDEX.md, 한글)로 이전. 원본은 `docs/_old/`.
- ops-07 — `feat/ops-07-worker-rust`: 체류 수집기를 Rust 서버로(병합 = 유지 결정, PR 닫기 = 체류 수집 빼기). 배포는 사람.
- ux-01 — 브랜치 없음: 에셋 예산 일부 남음 (`portfolio.json` ~74 KB, `style.css` ~51 KB).
- ops-03 — 브랜치 없음: 미머지 브랜치 6개 살릴지·폐기할지 결정 대기.

## 사이트 구성 (site)

| 묶음 (L4) | 상태 | 단계 (L5) | ID |
|---|---|---|---|
| 한 페이지 섹션 구성 | done | Hero · Impact Strip · Philosophy · Research Focus · Education · Experience · 프로젝트 · 논문 · 수상 · 특허 · 활동 · 기술 · 연락처 · 이력 검색 아래 섹션은 제목 줄로 접힘 | [site-01](prd/site.md#site-01) |
| 비기능 요구 | done | 빌드 단계 없음 · 프레임워크 없음 · 정적 호스팅 · 외부 의존은 Google Fonts만 · 오프라인 우아한 저하 · WCAG AA 대비 | [site-02](prd/site.md#site-02) |

## 데이터·파이프라인 (data)

| 묶음 (L4) | 상태 | 단계 (L5) | ID |
|---|---|---|---|
| YAML 파이프라인 v2 | done | `data/career/*.yaml` SSOT · 연도별 분할 · `yaml-to-json.js --lang en/ko` · CI(`deploy.yml`) 연결 | [data-01](prd/data.md#data-01) |
| 한국어 번역·한국어 기본 화면 | todo | 비어 있는 `ko: ""` 채우기 · 프로젝트 제목 · 경력 직위 · 수상 · 한국어 방문자는 한국어 화면이 기본 | [data-02](prd/data.md#data-02) |
| 화면 설정값 → YAML | todo | `RESEARCH_INTERESTS`·`FEATURED_PROJECT_INDICES`를 `basic.yaml`로 · main.js 하드코딩 제거 | [data-03](prd/data.md#data-03) |
| 수치 한 곳에서 계산·필수 필드 검사 | dev | `scripts/counts.js` 집계 · 요약문 `{이름}` 자리 채움 · 화면·이력서·메타가 같은 수치 · 필수 필드가 빠지면 필드 이름으로 실패 · `npm test` 검사 | [data-07](prd/data.md#data-07) |
| 노출 위험 정리 | dev | 연락처 이메일 1개 · 병역 문구 · 국내 학회 국제 표시 해제 · 특허 등록 표시 | [data-08](prd/data.md#data-08) |

## 화면·사용성 (ux)

| 묶음 (L4) | 상태 | 단계 (L5) | ID |
|---|---|---|---|
| 에셋 예산 | dev | 사진 압축 (완료) · `portfolio.json` ≤ 60 KB · `style.css` ≤ 40 KB · minify/분할 검토 | [ux-01](prd/ux.md#ux-01) |
| 이력 검색 | todo | 검색창 하나로 모든 이력 섹션 거르기 · 한국어·영어 · 모든 낱말 일치(AND) · 한국어 띄어쓰기 무시 · 결과 수 · 결과 없음 안내 · `?q=` 링크 공유 | [ux-02](prd/ux.md#ux-02) |
| 핵심 인터랙션 회귀 기록 | todo | 언어 전환 · 논문 필터 · 모달 · user-scenarios 경량 기록 | [ux-04](prd/ux.md#ux-04) |
| 요소별 화면 개선 | dev | 섹션 순서 유지 · 접기는 `<details>` · 카드 형식 통일 · 페이지 단위 가로 넘기기(번호·점) · 높이 축소 | [ux-05](prd/ux.md#ux-05) |
| 글자 크기 조절·자연스러운 줄바꿈 | dev | 위·아래 글자 크기 버튼 · Ctrl+휠·Ctrl+키 확대 막지 않음 · 긴 글 자연스러운 줄바꿈 · 가장 큰 단계에서 가로 넘침 없음 | [ux-07](prd/ux.md#ux-07) |

## 운영·분석 (ops)

| 묶음 (L4) | 상태 | 단계 (L5) | ID |
|---|---|---|---|
| 방문 분석 | dev | CF Web Analytics · 체류 비콘 `analytics.js` · 수집 서버 `server/` · 배포·`COLLECTOR_URL` (사람) | [ops-01](prd/ops.md#ops-01) |
| 체류 수집 서버 Rust | dev | JS Worker → Axum 컨테이너 · Postgres INSERT 전용 역할 · 남용 제한 · `cargo test` 요청 표 | [ops-07](prd/ops.md#ops-07) |
| 레거시 스크립트 정리 | done | `sync-sheets.js` · `json-to-yaml.js` · `split-yaml.js` · `fill-ko.js` 제거 또는 legacy 브랜치 · `fix/scripts-cleanup` 병합 | [ops-02](prd/ops.md#ops-02) |
| 미머지 브랜치 정리 | todo | 브랜치 6개 분류 · 살릴지·폐기 결정 · 14일 넘은 미커밋 변경 2개 결정 | [ops-03](prd/ops.md#ops-03) |
| dev-history 카테고리 재편 | done | flat → `{ui}/` · 월별 summary 루트 유지 | [ops-04](prd/ops.md#ops-04) |
| dev-loop 1회전 | done | 페르소나 리뷰 · 시나리오 자동 검증 · 갭 → 백로그 · verdict PASS | [ops-05](prd/ops.md#ops-05) |
| 문서 구조 이전 (do-03/do-05) | dev | index.md → INDEX.md · prod·backlog → PRD + 상세 · 이력·보고서 → `_old/` · `gen-status --check` | [ops-06](prd/ops.md#ops-06) |
| 코드 위생 (설정·경로·비밀·주석) | dev | 설정 값 한 곳 · 절대 경로 없음 · 비밀은 env 파일만 · `.env.*` 무시 · 주석·함수 규칙 · 문서에 이력 없음 | [ops-08](prd/ops.md#ops-08) |
