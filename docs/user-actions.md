# user-actions (CareerPage) — 사람이 직접 해야 할 일

> 에이전트가 낸 "사람이 직접 해야 할 일"(계정·배포·설정). 시크릿 값 기록 금지(DONT 14).

## 보류

- [ ] **방문 분석 배포 (방문수 + 페이지별 체류)** — 2026-08-15
      코드는 완료(`assets/js/analytics.js`·`server/`). 활성화만 남음:
      1. `jehun-lee.work`를 **Cloudflare로 프론팅**(무료 플랜, DNS를 CF 네임서버로) → 대시보드 **Web Analytics** 활성화(방문·페이지·referrer, 쿠키리스, 스니펫 불필요).
      2. Postgres 하나 준비(예: Supabase) → 관리 역할로 `server/migrations/0001_dwell.sql` 실행 → `ALTER ROLE collector LOGIN PASSWORD '<새 비밀번호>'`.
      3. 컨테이너 호스트 하나 고르기(판단표 기본 Fly.io) → `server/Dockerfile` 이미지 배포, 호스트 설정에 `.env.example`의 세 값(`DATABASE_URL`은 `collector` 역할 + `sslmode=require` 이상, `ALLOWED_ORIGIN=https://jehun-lee.work`).
      4. `assets/js/analytics.js`의 `COLLECTOR_URL`에 서버 주소 기입 → PR 병합. 이때부터 체류 수집 시작.
      막힘: CF 계정 · DB · 컨테이너 호스트 가입(사람, 유료일 수 있음).
      우선순위: 낮 (쿠키리스·PII 없음 → 동의 절차 불필요)
      조회: 방문/페이지=CF Web Analytics 대시보드 · 체류/스크롤=Postgres `dwell` 표(SQL).

## 완료
<!-- 처리된 항목을 날짜와 함께 이동. -->
