# data — 데이터·파이프라인 (L2)
목차: [data-01](#data-01) YAML 파이프라인 v2 · [data-02](#data-02) 한국어 번역·한국어 기본 화면 · [data-03](#data-03) 화면 설정값 → YAML · [data-07](#data-07) 수치 한 곳에서 계산·필수 필드 검사 · [data-08](#data-08) 노출 위험 정리

정본(SSOT) = `data/career/*.yaml`. 생성 파일 (`data/portfolio.json`, `latex/sections/*.tex`)은 직접 고치지 않는다. 흐름은 [pipeline.md](../pipeline.md), 스키마는 [data/schema.md](../data/schema.md).

<a id="data-01"></a>
## data-01 · YAML 파이프라인 v2
이유: Google Sheets 동기화 대신 이중 언어(en/ko) YAML 한 곳에서 사이트와 이력서 PDF를 만든다 (2026-04-20).
- `data/career/*.yaml` 신설, 프로젝트(4개 파일)·논문(4개 파일)은 연도 구간별 분할.
- `scripts/yaml-to-json.js` 변환기, `--lang en|ko` 지원. CI(`.github/workflows/deploy.yml`)가 YAML 파이프라인을 쓴다.
- QA: `node scripts/yaml-to-json.js`가 오류 없이 `data/portfolio.json`을 만든다.
- Status: done

<a id="data-02"></a>
## data-02 · 한국어 번역·한국어 기본 화면
이유 (2026-04-20): 대부분의 `ko: ""` 필드가 아직 비어 있고, 한국어 방문자도 영어 화면으로 시작한다. (예전 data-06 "한국어 홈페이지 토글"을 2026-12-06 합침.)
- 단계: 프로젝트 제목 · 경력 직위 · 수상 채우기 → 모든 ko 필드가 채워지면 한국어 브라우저 방문자의 기본 화면을 한국어로.
- 참조: data/career/*.yaml, [pipeline.md](../pipeline.md)
- QA: `npm test`가 `portfolio.ko.json`의 빈 ko 필드를 찾으면 실패한다. UC-4 언어 토글 통과, 한국어 브라우저로 열면 한국어 화면.

<a id="data-03"></a>
## data-03 · 화면 설정값 → YAML
이유 (2026-04-24): 화면 설정값이 main.js에 하드코딩되어 SSOT 원칙과 어긋난다. (예전 data-04 "대표 프로젝트 번호 → YAML"을 2026-12-06 합침. `HERO_TAGS`는 이미 없어짐.)
- 단계: `RESEARCH_INTERESTS`와 `FEATURED_PROJECT_INDICES`를 `basic.yaml`로 옮기고 main.js는 JSON에서 읽는다.
- 참조: assets/js/main.js
- QA: `assets/`에서 두 상수 검색 결과 0, Research Focus와 대표 프로젝트 카드가 그대로 렌더된다. YAML 값만 바꿔 대표 카드가 바뀐다.

<a id="data-07"></a>
## data-07 · 수치 한 곳에서 계산·필수 필드 검사
이유: 화면·이력서·메타에 손으로 쓴 수치가 서로 달랐다 (2026-09-03 발견, 2026-11-12 페르소나 리뷰 재확인).
- `scripts/counts.js`가 YAML에서 프로젝트·PM·저널·국제 학회·특허 수를 센다. 국제 학회 = `type: Conference` + `global: true`.
- `basic.yaml` 요약문은 `{projects}` 같은 자리 표시를 쓰고, `yaml-to-json.js`가 채운다. 모르는 이름이면 빌드 실패.
- 화면 Impact Strip은 `portfolio.json`의 `counts`를 쓴다. `philosophy.yaml`의 `stats`는 삭제.
- `index.html` 메타 설명의 수치는 손으로 쓰되 `npm test`(`scripts/check-data.js`)가 집계와 비교한다. CI 배포 전에 실행.
- 필수 필드 검사 (예전 data-05 "YAML 스키마 검증"을 2026-12-06 합침, 아직 없음): `npm test`가 파일별 필수 필드를 확인하고, 빠지면 필드 이름이 담긴 오류로 실패해야 한다. 지금 `scripts/check-data.js`는 수치·플래그만 검사한다.
- QA: `npm test` 통과. 메타 숫자를 바꾸면 실패한다. 필수 필드를 뺀 YAML이면 그 필드 이름으로 실패한다.

## data-08 · 노출 위험 정리
이유: 2026-11-12 HR·채용 담당 페르소나 리뷰에서 지적.
- 고객사 실명 표기는 허용 (2026-11-13 사용자 확인, #27 삼성바이오로직스).
- 사이트 연락처 이메일은 1개. 전화번호는 `basic.yaml`의 `phone`에 두고 이력서에만 출력.
- 병역은 "전문연구요원 (병역 대체 복무)"으로 표기, 소속 기관 문구 삭제.
- 국내 학회(Korea CDE)는 `global: false`. `npm test`가 국내 학회의 국제 표시를 막는다.
- 특허는 `status: granted`면 "등록"·발명자 수를 표시.
- QA: 화면·이력서 PDF에 두 번째 이메일과 국방부 문구가 없다.
