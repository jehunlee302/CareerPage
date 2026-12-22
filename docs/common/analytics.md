> 목적: CareerPage 방문 분석. 원칙 = ~/.claude/docs/rules/analytics.md. events 표·자생 생태계는 없음(포트폴리오).

# 방문 분석 (프로젝트 델타)

방문 지표 + 페이지별 체류("어느 페이지를 유심히 봤는지"). 2계층:

## 1) 방문 수·페이지·유입 — Cloudflare Web Analytics (코드 0)
- 쿠키 없음 · PII 없음 · 동의 배너 불필요. 방문 수 · 페이지뷰 · referrer.
- 전제: `jehun-lee.work`를 Cloudflare로 프론팅 → 대시보드에서 활성화 (사람, [user-actions.md](../user-actions.md)).

## 2) 페이지별 체류·스크롤 — 자체 비콘 + Rust 수집 서버

| 부분 | 파일 | 하는 일 |
|---|---|---|
| 비콘 | `assets/js/analytics.js` | 활성 체류 ms(탭 숨김 때 멈춤) · 최대 스크롤 % → `sendBeacon` 1회(`text/plain`) |
| 수집 서버 | `server/` (Axum, 컨테이너) | 검사 → Postgres `dwell` 한 줄 |
| 켜기 | `analytics.js`의 `COLLECTOR_URL` | 비면 아무것도 안 보냄 |

수집 규칙 (`server/src/main.rs`, 시험 = 같은 파일 표):

| 요청 | 응답 | 저장 |
|---|---|---|
| `OPTIONS` | 204 | — |
| `POST` 외 | 405 | — |
| 본문 512바이트 넘음(길이 헤더 없어도) | 413 | — |
| JSON 아님 · 빈 본문 · 범위 밖 수 | 400 | — |
| 같은 프로세스에서 1분에 600줄 넘음 | 429 | — |
| 그 밖 | 204 | `path`(문자열이면 NUL 빼고 UTF-16 200단위, 아니면 `/`) · `dwell_ms` 0~86 400 000 · `scroll_pct` 0~100 (숫자 아니면 0) · `created_at` |

- 모든 응답에 같은 CORS 헤더, 허용 출처 = `ALLOWED_ORIGIN` 하나. `text/plain` 비콘은 사전 요청이 없어 출처를 막지 못함. 누구나 가짜 점을 보낼 수 있음(분석용이라 허용, 크기·분당 상한).
- 저장·읽기 안 함: IP · User-Agent · 쿠키 · `Origin` · `Referer` · 식별자. 요청 로그 없음. 호스트 앞단 프록시는 IP를 기록할 수 있음.
- 조회: Postgres에서 SQL (예: `SELECT path, avg(dwell_ms), avg(scroll_pct) FROM dwell GROUP BY path`), 관리 역할로.

## 배포 (사람)
[user-actions.md](../user-actions.md) "방문 분석 배포".

## 비대상
- events 표 · 로그인 · 퍼널 · retention (계정·반복 행동 없는 정적 포트폴리오).
