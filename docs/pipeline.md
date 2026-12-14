# 데이터 파이프라인

## 흐름

```
data/career/*.yaml        정본, 여기만 고침
   ▼  node scripts/yaml-to-json.js [--lang ko]
data/portfolio(.ko).json  사이트가 읽음
   ▼  PR 병합 → .github/workflows/deploy.yml (JSON 2개 + 이력서 PDF 4개, github-actions[bot] 커밋)
GitHub Pages → GoDaddy CNAME → https://jehun-lee.work
```

## 스크립트

| 스크립트 | 입력 → 출력 | 옵션 | 언제 |
|---|---|---|---|
| `scripts/yaml-to-json.js` | YAML → `data/portfolio.json` · `portfolio.ko.json` | `--lang en\|ko` (기본 en) | 데이터 수정 때마다 |
| `scripts/yaml-to-latex.js` | YAML → `latex/resume.tex` · `latex/sections/*.tex` | `--lang en\|ko` · `--brief` (경력기술서 제외) | 이력서 PDF |
| `scripts/check-data.js` | YAML · 두 JSON · `index.html` 메타 대조 | 없음 | `npm test` |
| `scripts/career.js` · `counts.js` | 공통: YAML 읽기 · 언어 추출 · 수치 집계 | - | 위 스크립트가 불러 씀 |

| 변환 | 규칙 |
|---|---|
| 여러 파일 | `projects-*.yaml` · `publications-*.yaml` 합침, `index` 큰 순 |
| 언어 추출 | `{ en, ko }` → 고른 언어 값, 배열·중첩 포함. `ko`가 비면 `en` |
| 키 이름 | YAML `snake_case` → JSON `camelCase` (`is_pm` → `isPM`, `full_citation` → `fullCitation`) |
| 이력서 | 한 번에 한 언어. `cd latex && xelatex resume.tex`로 PDF를 만든 뒤 다음 언어 (CI가 4개 모두 빌드) |
| 의존성 | `js-yaml` 하나 |

## 데이터 수정 순서

| # | 할 일 |
|---|---|
| 1 | 고칠 YAML 파일 확인, `git status` 깨끗한지 확인 |
| 2 | YAML 수정 ([data/schema.md](data/schema.md)) |
| 3 | `node scripts/yaml-to-json.js` · `node scripts/yaml-to-json.js --lang ko` (오류 · `⚠ not found` 경고 · 항목 수 확인) |
| 4 | `npm test` |
| 5 | 브라우저에서 `index.html`, 고친 섹션, EN/KO 전환 확인 |
| 6 | `data/portfolio.json` · `data/portfolio.ko.json` 함께 커밋 → PR |

되돌리기: 잘못된 커밋을 되돌리는 PR(`git revert <sha>`) 병합 → 다시 배포.

## YAML 작성 규칙

| 규칙 | 내용 |
|---|---|
| 두 언어 필드 | `en:` · `ko:` 둘 다 채움. 번역 전이면 `ko: ""` |
| 순서 | 새 항목이 배열 맨 위 |
| 새 연도 구간 | 새 파일 (예: `projects-2026-2027.yaml`). 분할 기준: [contributing.md](contributing.md) |
| `index` | 겹치지 않는 연속 번호. 새 항목 = 최댓값 + 1 |
| 필수 필드 | [data/schema.md](data/schema.md) |
| 날짜 | 기간 `YYYY.MM - YYYY.MM`, 기간 길이 `Nm` |

| 자주 하는 수정 | 파일 | 필수 필드 | 선택 |
|---|---|---|---|
| 프로젝트 추가 | `data/career/projects-YYYY-YYYY.yaml` 맨 위 | `index` · `period` · `title` · `client` · `affiliated_institution` · `is_pm` | `details:` (purpose · role · tasks · achievements) |
| 논문 추가 | `data/career/publications-YYYY-YYYY.yaml` 맨 위 | `index` · `year` · `type` · `global` · `role` · `authors` · `title` · `venue` | `link:` |
| 개인 정보 수정 | `data/career/basic.yaml` | `en:` · `ko:` 둘 다 | Hero 섹션 확인 |

## 검사

| 검사 | 방법 |
|---|---|
| 수치 · 자리 채움 · 두 언어 항목 짝 · 메타 설명 수치 · 국내 학회 표시 | `npm test` (`scripts/check-data.js`) |
| 스키마 | 자동 검사 없음. 빌드 출력의 항목 수와 경고를 눈으로 확인 |
