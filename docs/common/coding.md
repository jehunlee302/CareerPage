# 코드 작성 규칙

파일 지도: [code-structure.md](code-structure.md). 구조 규칙: [contributing.md](../contributing.md).

## 구조

| 항목 | 규칙 |
|---|---|
| 한 페이지 | `index.html` 하나, 내용은 `assets/js/main.js`가 그림 |
| 빌드 없음 | 순수 HTML · CSS · JS. 번들러 · 프레임워크 없음 |
| 데이터 기반 | 내용은 모두 `data/portfolio.json`. HTML 껍데기에 내용을 적지 않음 |
| 정적 호스팅 | GitHub Pages, 서버 로직 없음 |
| 의존성 | 허용: 웹 글꼴(Pretendard CDN). 금지: jQuery · 외부 JS 라이브러리 · CSS 프레임워크 · Google Analytics 등 외부 스크립트. Node(개발용)는 `js-yaml`만 |

## JavaScript

| 항목 | 규칙 |
|---|---|
| 선언 | `const` 기본, 다시 대입할 때만 `let` |
| 이름 | 변수 `camelCase`, 상수 `UPPER_SNAKE_CASE` |
| 함수 | 40줄 이하. 렌더 함수는 데이터를 받아 HTML만 씀 |
| 주석 처리한 코드 | 두지 않음 |
| 문자열 (필수) | 사용자 문자열은 모두 `esc()`, 링크는 `safeUrl()` |
| DOM | `innerHTML`은 `esc()`를 거친 값만. `eval()` 금지. 쓰기 전에 요소 확인(`if (!el) return;`), 데이터가 없으면 건너뜀 |
| 렌더 | HTML 문자열을 만든 뒤 `innerHTML` 한 번 대입. DOM 읽기를 모아서 한 뒤 쓰기 |
| 이벤트 | 부모에 위임(`onclick`은 그리드에). 스크롤 리스너는 `{ passive: true }` |
| 애니메이션 | `IntersectionObserver` + CSS `transform` · `opacity` 전환. 스크롤 이벤트(내비바 제외) · `requestAnimationFrame` 반복 금지 |
| 페이지 넘김 | 숨긴 항목은 `display: none` |

## HTML · 접근성 · SEO

| 항목 | 규칙 |
|---|---|
| 태그 | 의미 있는 HTML5: `<header>` `<main>` `<section>` `<footer>` `<nav>` |
| 섹션 | `<section>`마다 내비 앵커와 같은 고유 `id` |
| 외부 링크 | `rel="noopener noreferrer"` + `target="_blank"` |
| 아이콘 버튼 | `aria-label` 필수 |
| 대비 | 4.5:1 이상 (WCAG AA). 색만으로 상태를 나타내지 않음 |
| 키보드 | 모든 조작 요소에 초점, 초점 테두리 2px `var(--blue)` |
| `<title>` | `Jehun Lee \| [Theme]` |
| 메타 설명 | 160자 이하. Open Graph 태그는 `<head>`에 |
| `<h1>` | 페이지에 1개 |

## 성능

| 에셋 | 상한 |
|---|---|
| `style.css` | 40 KB |
| `main.js` | 45 KB |
| `portfolio.json` | 60 KB |
| 이미지 합계 | 500 KB (`jehun.jpg` 200 KB 이하 권장) |
| 페이지 전체 | 700 KB 미만 |

| 항목 | 규칙 |
|---|---|
| CSS | `<head>`에서 동기 로드. 늦게 불러오지 않음 |
| JS | `<body>` 끝에서 로드 |
| 글꼴 | HTML `<link>`로. CSS `@import` 금지 |
| 이미지 | JPEG. 배경은 CSS `url()`. 사진이 실패하면 이니셜(`photo-fallback`) |
| 아이콘 | 인라인 SVG. 스프라이트 없음 |
| JSON | `DOMContentLoaded`에 `fetch()` 한 번 |
| 캐시 | CSS · JS 주소의 `?v=` 값을 바꿔 새로 받게 함 |
