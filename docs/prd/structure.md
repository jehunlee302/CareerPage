# structure — CareerPage 구조

파일별 역할: [common/code-structure.md](../common/code-structure.md).

## 폴더 지도

| 경로 | 역할 |
|---|---|
| `data/career/` | 정본 YAML |
| `data/portfolio*.json` · `data/resume-*.pdf` | 생성 파일. CI 봇이 커밋 |
| `scripts/` | 빌드 · 검사 (Node) |
| `latex/` | 이력서 클래스 · 글꼴. `resume.tex` · `sections/`는 생성, git 제외 |
| `server/` | 체류 수집 서버 (Rust · Axum · 컨테이너, [ops-07](ops.md#ops-07)) |
| `tests/golden/` | 화면 렌더 기준 출력 |

화살표 `A → B`: B가 A를 읽거나 불러온다. 점선: 전송(수집 주소가 비어 꺼짐).

```mermaid
flowchart LR
  yaml["data/career/*.yaml"] --> career["scripts/career.js"]
  career --> toJson["scripts/yaml-to-json.js"]
  career --> toLatex["scripts/yaml-to-latex.js"]
  career --> check["scripts/check-data.js"]
  counts["scripts/counts.js"] --> toJson
  counts --> check
  toJson --> json["data/portfolio.json<br/>data/portfolio.ko.json"]
  toLatex --> tex["latex/resume.tex<br/>latex/sections/*.tex"]
  tex --> pdf["data/resume-*.pdf"]
  json --> check
  html["index.html"] --> check
  json --> main["assets/js/main.js"]
  json --> search["assets/js/search.js"]
  main --> search
  main --> html
  search --> html
  textSize["assets/js/text-size.js"] --> html
  analytics["assets/js/analytics.js"] --> html
  analytics -.-> collector["server/ (Rust)"]
  collector --> pg[("Postgres dwell")]
```

## 결과물

| 결과물 | 만드는 명령 | 기준 출력 |
|---|---|---|
| `data/portfolio.json` · `data/portfolio.ko.json` | `node scripts/yaml-to-json.js` · `--lang ko` | 커밋된 두 파일 (`npm test`가 YAML 수치와 대조) |
| 화면 HTML | `npm test` | `tests/golden/render.en.json` · `render.ko.json` |
| `latex/resume.tex` · `latex/sections/*.tex` | `node scripts/yaml-to-latex.js --lang en\|ko [--brief]` | 없음 — git 제외 |
| `data/resume-{en,ko}.pdf` · `-brief.pdf` | `.github/workflows/deploy.yml` (XeLaTeX) | 없음 — CI가 만드는 PDF |

## 데이터

| 데이터 | 정본 | 예시 |
|---|---|---|
| YAML 스키마 · JSON 계약 | [data/schema.md](../data/schema.md) | `data/career/*.yaml` |
| 사이트 JSON | `scripts/yaml-to-json.js` | `data/portfolio.json` |
| 렌더 시험 입력 | - | `tests/golden/input.en.json` · `input.ko.json` |
