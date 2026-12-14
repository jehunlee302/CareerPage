# Section Layout Map

Sections alternate light/dark for visual rhythm.

## Order (top to bottom)

| # | Section | ID | Background | Key Element |
|---|---------|----|-----------:|-------------|
| 1 | Hero | `#hero` | Light: pale blue veil over bg image; dark theme navy | Typewriter, photo orbit, CTA |
| 2 | Impact Strip | `#impact` | Light: pale blue band (`--hl-band`); dark theme navy | Auto-counted stats |
| 3 | Philosophy | `#philosophy` | Light (bg-alt), dark theme navy | Headline, lead, body, 3 pillars |
| 4 | Research Focus | `#research` | White | 6 research cards (3-col) |
| 5 | Education | `#education` | Light (bg) | Timeline + thesis expand |
| 6 | Experience | `#experience` | Alt (bg-alt) | Timeline + responsibilities |
| 7 | Featured Projects | `#featured` | Light: pale blue band (`--hl-band`); dark theme navy | 3 highlight cards |
| 8 | All Projects | `#projects` | White | Filtered/paged grid (3-col) |
| 9 | Publications | `#publications` | Alt (bg-alt) | Filtered/paged list |
| 10 | Awards | `#awards` | White | Paged 3-col grid |
| 11 | Patents | `#patents` | Alt (bg-alt) | Card list |
| 12 | Activities | `#activities` | White | Paged 3-col grid |
| 13 | Skills | `#skills` | Alt (bg-alt) | Category card cloud |
| 14 | Contact | `#contact` | Light: pale blue band (`--hl-band`); dark theme navy | Email, social links |
| 15 | Footer | `footer` | Light (white bar), dark theme navy | Name, copyright, updated |

## 접기

Hero · Impact Strip · Philosophy · 이력 검색(`#search`, 흰 띠) · Research Focus는 늘 펼침(Philosophy는 본문과 기둥 설명만 접힘). 검색창이 Research Focus 위라서 결과는 모두 검색창 아래에 나온다. 5번(Education)부터 14번(Contact)까지는 `<details class="fold">`로 제목 줄만 보인다(모든 폭). `#섹션` 링크는 해당 섹션을 펼치고 스크롤(`setupFolds`), 검색은 맞는 섹션을 펼친다. 상세는 [site-01](../prd/site.md#site-01).

## Navigation

Nav bar: `Philosophy → Education → Experience → Projects → Publications → Awards → Contact`

- Sticky header with scroll shadow
- Active section highlighted via `IntersectionObserver`
- Mobile: hamburger toggle → dropdown

## Responsive Grid Behavior

| Breakpoint | Grid Layout | Notes |
|------------|------------|-------|
| Desktop (>= 960px) | 3 columns | Default for all card grids |
| Tablet (< 768px) | 2 columns | Research (프로젝트·논문·수상·활동·주요 프로젝트의 열 전환 폭은 design-system.md 표) |
| Small (< 480px) | 1 column | Everything stacks vertically |

