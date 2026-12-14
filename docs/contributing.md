# 기여 규칙

코드·문서를 더하거나 고칠 때의 구조 규칙. 파일 지도: [common/code-structure.md](common/code-structure.md). 문서 지도: [INDEX.md](INDEX.md).

## 폴더

| 규칙 | 내용 |
|---|---|
| 폴더는 파일 2개부터 | 파일 1개는 `docs/` 바로 아래 (`docs/deploy.md`). 같은 주제 2개 이상이면 폴더, 5개 이상이면 하위 폴더 검토 |
| 깊이 3단계까지 | `docs/ui/design-system.md`가 최대 |
| 이름 | 영문 소문자 `kebab-case`, 약어 금지, 담긴 내용을 말하는 이름 (`ui/`, `data/`) |

## 파일 이름

| 대상 | 규칙 | 예 |
|---|---|---|
| MD 문서 | `kebab-case.md` | `design-system.md` |
| YAML 데이터 | `{section}.yaml` · `{section}-{시작 연도}-{끝 연도}.yaml` | `projects-2024-2025.yaml` |
| JS · CSS | `camelCase` 또는 `kebab-case` (기존 패턴) | `main.js`, `style.css` |
| 스크립트 | `kebab-case.js` | `yaml-to-json.js` |
| 이미지 | `kebab-case.{ext}` | `background.jpg` |
| 생성 파일 | 원본 이름 기반 | `portfolio.json`, `portfolio.ko.json` |

금지: 한글 파일명 · 공백 · 밑줄(YAML 키 `is_pm`은 예외) · 대문자 시작(`CLAUDE.md`, `CNAME`, `INDEX.md`, `PRD.md` 같은 관례 예외).

## 문서

| 규칙 | 내용 |
|---|---|
| 한 정보 한 곳 | 같은 내용을 두 곳에 쓰지 않음. 다른 곳은 링크만 |
| 한 문서 한 주제 | 다른 주제는 링크 |
| 새 문서 | [INDEX.md](INDEX.md)에 행 추가, 기존 문서와 겹치는지 확인 |
| 형식 | H1은 파일당 1개, H2 큰 주제, H3 세부, H4 이상은 피함. 비교·대응은 표. 코드 블록에 언어 표시 |

| 정보 | 정본 |
|---|---|
| 파일 지도 | [common/code-structure.md](common/code-structure.md) |
| 파이프라인 흐름 · 명령 | [pipeline.md](pipeline.md) |
| 디자인 토큰 (색 · 글꼴 · 간격) | [ui/design-system.md](ui/design-system.md) |
| YAML 스키마 | [data/schema.md](data/schema.md) |
| 배포 | [deploy.md](deploy.md) |

## 코드

| 원칙 | 내용 |
|---|---|
| 파일 수 최소 | CSS는 `style.css` 1개. 화면 JS는 `assets/js/` 파일 목록([common/code-structure.md](common/code-structure.md))에서 늘리지 않음 |
| 생성 파일 직접 수정 금지 | `portfolio.json` · `portfolio.ko.json` · `latex/sections/*.tex` |
| YAML이 유일한 원본 | 사이트에 보이는 경력 데이터는 모두 `data/career/*.yaml`에서 시작 |
| 코드와 문서는 같은 PR | 아래 표의 문서를 함께 고침 |

| 코드 변경 | 함께 고칠 문서 |
|---|---|
| YAML 스키마 | [data/schema.md](data/schema.md) |
| 빌드 스크립트 | [pipeline.md](pipeline.md) |
| HTML 섹션 추가 · 순서 | [ui/sections.md](ui/sections.md) |
| 새 컴포넌트 · CSS | [ui/components.md](ui/components.md) |
| CSS 변수 · 토큰 · 반응형 기준 폭 | [ui/design-system.md](ui/design-system.md) |
| 배포 과정 | [deploy.md](deploy.md) |
| 새 파일 | [common/code-structure.md](common/code-structure.md) · [INDEX.md](INDEX.md) |

새 섹션 순서: YAML 스키마 → `scripts/yaml-to-json.js` → `index.html` → `style.css` → `main.js` 렌더 함수(40줄 이하, `esc()` 필수) → 토큰(`style.css` `:root`).

## YAML 분할

| 데이터 | 분할 | 이유 |
|---|---|---|
| 프로젝트 · 논문 | 2년 단위 파일 (`projects-2024-2025.yaml`) | 파일 크기 |
| 나머지 | 섹션당 1개 (`basic.yaml`, `skills.yaml`) | 항목 적음 |

새 파일 이름은 `scripts/career.js` `loadMerged()`가 찾는 앞머리(`projects-`, `publications-`)와 맞춘다.

## Git

| 항목 | 규칙 |
|---|---|
| 커밋 | `type: short description` (영문 · 현재형 · 소문자). 규칙을 바꾸면 이유를 커밋 메시지에 |
| type | `feat` 새 기능 · `fix` 버그 · `refactor` 동작 그대로 개선 · `docs` 문서 · `build` 빌드 스크립트·CI · `style` CSS·UI |
| 브랜치 | `feat/<PRD id>-<slug>` |
| PR | 관련 문서 변경 포함. [PRD.md](PRD.md) 행 상태 갱신 (끝나면 `done`, 상세 앵커에 `- Status: done`) |
