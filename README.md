# JR.WAVE — TikTok Live & Creator Agency

틱톡 라이브/크리에이터 에이전시 **JR.WAVE**의 브랜드 아이덴티티와 반응형 원페이지 홈페이지입니다.
외부 라이브러리·CDN 없이 `index.html` + `styles.css` + `app.js` + `assets/` 만으로 동작합니다. (`file://`로 열어도 그대로 동작)

---

## 1. 브랜드

| 항목 | 내용 |
|---|---|
| 이름 | **JR.WAVE** (제이알웨이브) |
| 의미 | **J**oin & **R**ise — "합류하고, 떠오른다" |
| 슬로건 | **WE MAKE WAVES.** / 우리가 파도를 만든다 |
| 포지션 | 틱톡 라이브 크리에이터 에이전시 (발굴 · 송출 · 정산 · 글로벌) |
| 톤 | 서울 성수 → 글로벌, 네온·크롬·글로우, 과감한 타이포 |

여자친구분이 추천한 **JR** 이니셜은 그대로 살리고, `제이알 미디어`처럼 읽히지 않도록 도트 표기(`JR.WAVE`)와 영문 슬로건으로 글로벌 MCN 느낌을 냈습니다.

**후보였던 다른 이름** (원하면 교체 가능)
- `JR.STUDIO` — 스튜디오 중심, 안정적
- `JR.LAB` — 실험·AI 콘텐츠 강조
- `JR.SIGNAL` — 알고리즘/신호 이미지

이름을 바꾸려면 `index.html`의 `JR`/`WAVE` 표기, `app.js`의 접수번호 prefix(`JR-`), 로고 이미지를 함께 바꾸면 됩니다.

### 로고 파일
- `assets/jr-logo.png` — 심볼 + 워드마크 락업 (투명 배경, 2000×1000)
- `assets/jr-symbol.png` — 3D 모노그램 심볼 단독 (투명, 글로우 포함)
- `assets/jr-symbol-square.png` — SNS/OG용 정사각 심볼
- `assets/favicon.png` — 256px 파비콘
- `downloads/jr_agency_logo.png` — 다크 배경 브랜드 보드 (2000×1000)
- `downloads/jr_agency_preview.png` — 데스크톱+모바일 콜라주

---

## 2. 페이지 구성

1. **Hero** — 캔버스 오로라 + 파티클 + 웨이브, 글리치/그라데이션 키네틱 타이포
2. **Marquee** — 무한 스크롤 텍스트 배너
3. **Stats** — 스크롤 시 카운트업 (조회수·크리에이터·정산·국가)
4. **Why JR** — 3D 틸트 + 스포트라이트 보더 글래스 카드 4종
5. **Creators** — 3D 틸트 쇼케이스 카드 3종 + 지원 유도 배너
6. **Revenue Simulator** — 방송시간·팔로워·다이아 슬라이더 → 예상 월 수익 실시간 계산
7. **Apply** — 3단계 안내 + 지원 폼(유형·틱톡 ID·연락처) + 접수 확인 티켓/컨페티
8. **Footer** — 연락처, 사이트맵, 대형 워드마크

### 기술 포인트
- 순수 Canvas 2D (WebGL/CDN 없음): 오로라 그라디언트, 사인 웨이브, 파티클/별자리, 포인터 추적. 히어로가 화면 밖이면 애니메이션 정지.
- IntersectionObserver 기반 스크롤 리빌·카운트업·네비 활성화
- 틸트 카드(최대 9°), 마그네틱 버튼, 카드 스포트라이트, 커서 글로우, 그레인 오버레이, 스크롤 진행 바
- `prefers-reduced-motion`에서 모든 모션 최소화
- 한국어/English 토글 (`html[data-lang]`, `data-lang-ko` / `data-lang-en`), 선택은 localStorage에 저장

---

## 3. 수정 가이드

### 문구
HTML에서 언어별로 두 개의 span을 나란히 두면 됩니다.
```html
<span data-lang-ko>한국어 문구</span><span data-lang-en>English copy</span>
```
폼 placeholder는 `data-ph-ko` / `data-ph-en`, 셀렉트 옵션은 `data-ko` / `data-en`.

### 숫자
```html
<span data-count="1240000000" data-fmt="views">0</span>
```
`data-fmt`: `views`(12.4억 / 1.24B) · `money`(38억 / ₩3.8B) · `plain`.

### 색/폰트
`styles.css` 상단 `:root`의 `--cyan` `--magenta` `--violet` `--grad` 값만 바꾸면 전체 톤이 바뀝니다.

### 지원 폼 연결 (배포 전 필수)
현재 `app.js` 상단의 `FORM_ENDPOINT`가 비어 있어, 제출 내용이 **브라우저 localStorage에만 저장**되고 실제로 전송되지는 않습니다.
Formspree·Basin·자체 API 주소를 넣으면 JSON POST로 전송됩니다.
```js
var FORM_ENDPOINT = 'https://formspree.io/f/XXXXXXX';
```

### 배포 전 교체할 예시 값
- 통계 수치(12.4억 뷰, 128명, 38억 원, 24개국)와 크리에이터 3명(YUNA / DOHYUN / MIDNIGHT)은 **샘플**입니다.
- 이메일 `hello@jrwave.agency`, `partners@jrwave.agency`, 카카오 `@jrwave`, 주소 `성수이로 00`, 사업자등록번호 `000-00-00000`, 대표명
- 푸터 SNS 링크는 현재 `#apply`로 연결되어 있습니다.
- 수익 시뮬레이터는 월 26일 방송 · 다이아 1개 6.5원 · 수수료 10% 가정의 **추정치**입니다.

---

## 4. 검증 결과

헤드리스 Chromium(Playwright)으로 `http://`와 `file://` 모두 확인:

| 항목 | 결과 |
|---|---|
| 콘솔 에러 | 0 |
| 실패한 요청 / 404 | 0 |
| 깨진 이미지 | 0 |
| 가로 스크롤 오버플로 | 390 / 768 / 1024 / 1440 / 1920px 전부 0 |
| 폰트 로드 | Anton, Space Grotesk 정상 (TTF 동봉) |
| KO/EN 전환 | 정상 (본문·폼 라벨·접수 티켓까지 전환) |
| 수익 시뮬레이터 | 슬라이더 입력 → 총액·차트·동시 시청자 즉시 갱신 |
| 지원 폼 | 빈 제출 시 4개 필드 오류 표시 → 정상 제출 시 접수번호 발급 |

---

## 5. 파일

```
websites/jr-agency/
├─ index.html
├─ styles.css
├─ app.js
├─ README.md
└─ assets/
   ├─ jr-logo.png            (락업, 투명)
   ├─ jr-symbol.png          (심볼, 투명)
   ├─ jr-symbol-square.png
   ├─ favicon.png
   ├─ creator-1.jpg ~ creator-3.jpg
   └─ fonts/anton-latin.ttf, space-grotesk-latin.ttf
```
