// 3일차 슬라이드별 웹앱 활동. 슬라이드 순서는 slides/day3/deck.json에 있습니다.
// 인증키는 저장소에 적지 않습니다. 강사가 관리 화면에서 붙여 넣고 '학생에게 공개'를 누르면 학생 화면에 나타납니다.

const KEY = "여기에_인증키_붙여넣기";

export const P_NEIS = `NEIS 오픈API로 '우리 학교 오늘' 웹앱을 HTML 한 파일로 만들어줘.

[인증키] ${KEY}
이 키를 한 글자도 바꾸지 말고 코드 맨 위에 const API_KEY 로 넣어줘.
모든 요청은 https://open.neis.go.kr/hub/API이름?KEY=키&Type=json&pIndex=1&pSize=100 형식으로 보내줘.

1) 학교 이름을 입력하면 schoolInfo API(SCHUL_NM)로 교육청 코드(ATPT_OFCDC_SC_CODE)와 학교 코드(SD_SCHUL_CODE)를 찾아줘. 같은 이름 학교가 여러 개면 목록에서 고르게 해줘.
2) 학년과 반을 입력받아줘.
3) 급식: mealServiceDietInfo API로 급식을 불러와. 메뉴는 한 줄에 하나씩 보여주고, (1.5.6) 같은 알레르기 번호는 화면에서 빼되 경고 확인에 써줘. CAL_INFO의 칼로리는 크게 보여줘.
4) 시간표: 중학교는 misTimetable, 고등학교는 hisTimetable, 초등학교는 elsTimetable API(GRADE, CLASS_NM)로 그 반의 시간표를 교시 순서대로 보여줘.
5) 데이터가 없으면(INFO-200) "이 날은 정보가 없어요"라고 안내해줘.
6) 알레르기: 아래 19가지를 체크박스로 보여주고, 고른 번호가 들어간 메뉴는 빨간색과 ⚠️로 강조하며 어떤 알레르기 때문인지 알려줘.
1 난류, 2 우유, 3 메밀, 4 땅콩, 5 대두, 6 밀, 7 고등어, 8 게, 9 새우, 10 돼지고기, 11 복숭아, 12 토마토, 13 아황산류, 14 호두, 15 닭고기, 16 쇠고기, 17 오징어, 18 조개류, 19 잣
7) 디자인: 화면은 급식 카드와 시간표 카드 두 개로, 중학생이 쓰기 좋게 귀엽고 깔끔하게 만들어줘. ← 이 줄을 내 마음대로 바꿔 보세요 (색, 분위기, 캐릭터, 글꼴)

8) 오늘 자동 표시: 학교, 학년, 반, 알레르기 선택을 브라우저(localStorage)에 저장해줘. 다음에 앱을 열면 다시 입력하지 않아도 그날 날짜를 계산해서 오늘 급식과 시간표를 바로 불러와줘. 날짜는 한국 시간 기준 20261204처럼 8자리로 보내줘. 오늘이 주말이면 다음 월요일 정보를 보여줘. 맨 위에 "오늘 ○월 ○일 ○요일"을 크게 보여줘.
9) 날짜 검색: 날짜 선택칸과 '어제', '오늘', '내일' 버튼을 만들고, 고른 날짜의 급식과 시간표를 보여줘. '이번 주 보기' 버튼을 누르면 월~금 급식과 시간표를 표로 보여줘(급식은 MLSV_FROM_YMD·MLSV_TO_YMD, 시간표는 TI_FROM_YMD·TI_TO_YMD로 한 번에 불러와).
10) 메뉴 검색: "치킨"처럼 메뉴 이름을 넣으면 이번 달 급식에서 그 메뉴가 나오는 날을 모두 찾아 날짜와 함께 보여줘.
11) '학교 바꾸기' 버튼을 누르면 저장된 정보를 지우고 처음부터 다시 입력하게 해줘.`;

export const P_WEATHER = `기상청 단기예보 API로 '오늘 뭐 챙기지?' 준비물 알림 웹앱을 HTML 한 파일로 만들어줘.

[인증키] ${KEY}
이 키를 한 글자도 바꾸지 말고 코드 맨 위에 const API_KEY 로 넣고, 요청할 때는 encodeURIComponent(API_KEY)로 넣어줘.

1) 요청 주소: https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst
   보낼 값: serviceKey, pageNo=1, numOfRows=1000, dataType=JSON, base_date, base_time, nx, ny
2) 위치 버튼: 제주시(nx=53, ny=38), 서귀포시(nx=52, ny=33). 처음에는 제주시.
3) base_time은 0200, 0500, 0800, 1100, 1400, 1700, 2000, 2300 중에서 지금(한국 시간)보다 1시간 넘게 지난 가장 최근 시각으로 골라줘. 새벽 3시 전이면 어제 날짜의 2300을 써줘.
4) 오늘 날짜의 TMP(기온), POP(강수확률), PTY(강수형태), SKY(하늘상태), WSD(풍속)를 시간대별로 정리해줘.
5) 준비물 규칙:
 - POP가 60% 이상인 시간이 있거나 PTY가 0이 아니면 ☂️ 우산
 - 가장 낮은 기온이 10℃ 이하면 🧥 겉옷, 5℃ 이하면 🧣 목도리·장갑
 - 가장 높은 기온이 28℃ 이상이면 💧 물병과 🧢 모자
 - SKY가 1(맑음)이고 낮 기온이 25℃ 이상이면 🧴 선크림
 - WSD가 9m/s 이상이면 💨 바람 조심
6) 준비물은 큰 카드로 보여 주고, 카드마다 왜 필요한지 한 줄로 알려줘. (예: "오후 3시 강수확률 70%")
7) 시간대별 기온과 강수확률은 작은 막대그래프로 보여줘.
8) 기상청 응답이 없거나 오류가 나면(인증키 오류, 접속 막힘 등) 이유를 화면에 짧게 보여 주고, 키가 필요 없는 Open-Meteo로 같은 규칙을 적용해줘.
   https://api.open-meteo.com/v1/forecast?latitude=33.4996&longitude=126.5312&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Asia/Seoul&forecast_days=1
   (서귀포시는 latitude=33.2541&longitude=126.5601)
   화면 아래에 '데이터 출처: 기상청' 또는 '데이터 출처: Open-Meteo'를 표시해줘.
9) 디자인: 아침에 휴대폰으로 보기 좋게, 날씨에 따라 배경색이 바뀌게(맑음 하늘색, 흐림 회색, 비 남색) 귀엽게 만들어줘.`;

export const P_FILE = `첨부한 파일은 공공데이터포털에서 내려받은 분리배출 품목 데이터야.
이 파일의 내용을 코드 안에 데이터로 넣어서, '이거 어디에 버려?' 분리배출 검색 웹앱을 HTML 한 파일로 만들어줘.

1) 먼저 파일의 열 이름과 앞의 5줄을 보여 주고, 어떤 열을 품목 이름·분류·버리는 방법으로 쓸지 알려줘.
2) 검색창에 물건 이름(예: 페트병, 우유팩)을 넣으면 맞는 품목을 찾아 분류와 버리는 방법을 카드로 보여줘. 글자 일부만 맞아도 찾아줘.
3) 분류(플라스틱, 종이, 캔, 유리 등) 버튼을 누르면 그 분류의 품목만 보여줘.
4) 찾는 품목이 없으면 "데이터에 없는 품목이에요"라고 안내하고, 비슷한 이름의 품목을 추천해줘.
5) 화면 아래에 '데이터 출처: 공공데이터포털 (파일 이름, 기준일)'을 표시해줘.
6) 디자인: 초록색 위주로, 큰 글씨와 큰 버튼으로 휴대폰에서도 쓰기 쉽게.`;

export const P_FILE_MINE = `첨부한 파일은 [어디]에서 내려받은 [무슨 데이터]야.
지금 Canvas에 있는 내 웹앱에 이 데이터를 넣어서 기능을 업그레이드해줘.

1) 먼저 파일의 열 이름과 앞의 5줄을 보여 주고, 내 웹앱에서 어떤 열을 쓸 수 있을지 3가지 제안해줘.
2) 이 데이터로 추가할 기능: [예: 검색, 지도에 표시, 순위, 추천]
3) 원래 있던 기능과 디자인은 그대로 두어줘.
4) 화면 아래에 '데이터 출처: (기관, 파일 이름, 기준일)'을 표시해줘.`;

export const P_BOOK = `너는 Google Apps Script를 잘 아는 선생님이야. 중학생인 내가 '진로상담 예약' 웹앱을 Apps Script만으로 만들 수 있게 도와줘.

[만들 것]
- 학생이 상담 시간을 골라 예약하면 Google 시트에 한 줄씩 저장되는 웹앱
- 오늘부터 주말을 뺀 5일 동안의 날짜를 보여줘.
- 상담 가능 시간(예시): 점심시간 12:40, 방과 후 16:00, 16:30. 실제 시간은 아직 모르니 코드 맨 위 SLOTS 배열로 만들고 "// 예시 시간: 실제 상담 시간으로 바꾸세요" 주석을 달아줘.
- 입력 칸: 학년·반(선택), 별명(이름 대신), 상담 주제(진로 탐색, 고등학교 진학, 공부 방법, 기타), 하고 싶은 말(선택, 200자까지)
- 이름, 전화번호, 주소 같은 개인정보는 받지 않기

[기능]
1) 이미 예약된 시간은 회색으로 막고 '예약 완료'로 보여줘. 두 명이 동시에 같은 시간을 예약하지 못하게 LockService를 써줘.
2) 예약하면 "○월 ○일 ○시 예약됐어요"와 예약 번호(4자리)를 보여줘.
3) 예약 번호를 넣으면 내 예약을 확인하고 취소할 수 있게 해줘.
4) 시트 이름은 '예약', 첫 줄 제목: 예약번호, 날짜, 시간, 학년반, 별명, 주제, 하고싶은말, 예약시각

[코드]
- 이 프로젝트는 시트의 '확장 프로그램 → Apps Script'에서 만든다고 생각하고 SpreadsheetApp.getActiveSpreadsheet()를 써줘.
- 파일은 Code.gs 하나로만 만들어줘. index.html 같은 HTML 파일은 따로 만들지 마.
- 화면 HTML 전체를 Code.gs 안의 백틱(\`) 문자열 변수 HTML에 넣고, doGet()에서 HtmlService.createHtmlOutput(HTML)로 보여줘. 휴대폰에서도 잘 보이게 .addMetaTag('viewport', 'width=device-width, initial-scale=1')도 붙여줘.
- 화면 HTML 안의 자바스크립트에는 백틱과 \${ }를 쓰지 말고 작은따옴표와 + 로 문자열을 이어줘. (바깥 백틱 문자열이 깨지지 않게)
- getSlots(), book(form), cancel(code) 함수를 만들고, 화면에서는 google.script.run으로 불러줘. 디자인은 깔끔하고 휴대폰에서도 보기 좋게.
- 코드는 한 덩어리로 줘서 Code.gs에 그대로 붙여 넣기만 하면 되게 해줘.
- 중학생이 이해할 수 있게 한국어 주석을 달아줘.
- 마지막에 '배포 → 새 배포 → 유형: 웹 앱' 하는 순서를 단계별로 알려줘.`;

export const P_SAVE_A = `지금 Canvas에 있는 내 웹앱에, 사용자가 입력한 내용을 Google 시트에 저장하고 저장된 기록을 다시 불러와 보여 주는 기능을 붙여줘.

- 저장할 것: [예: 메뉴 좋아요 / 투표 / 체크한 준비물 / 별점과 한 줄 평]
- 저장한 기록으로 보여 줄 것: [예: 인기 메뉴 순위 / 투표 결과 그래프 / 평균 별점]

1단계. Apps Script 코드(Code.gs)를 따로 써줘.
- 시트 이름 'data', 첫 줄 제목: 시각, 그리고 저장할 항목들
- doPost(e): e.postData.contents의 JSON을 시트에 한 줄로 저장하고 {"ok":true}를 JSON으로 돌려줘
- doGet(e): 시트의 모든 줄을 JSON 배열로 돌려줘
- 이름, 전화번호 같은 개인정보는 저장하지 않기

2단계. 내 웹앱 코드를 고쳐줘.
- 코드 맨 위에 const SHEET_URL = "여기에_웹앱_URL_붙여넣기";
- 저장: fetch(SHEET_URL, { method: "POST", body: JSON.stringify(데이터) }) (headers는 넣지 말아줘)
- 불러오기: fetch(SHEET_URL)로 받아서 '저장한 기록으로 보여 줄 것'을 화면에 그려줘
- 저장 중, 저장 완료, 실패를 화면에 보여줘
- 원래 기능과 디자인은 그대로 두어줘

3단계. Apps Script 배포 순서를 알려줘. (배포 → 새 배포 → 웹 앱 → 실행: 나 → 액세스: 모든 사용자)`;

export const P_SAVE_B = `학교 계정이라 Apps Script 웹앱을 '모든 사용자'로 배포할 수 없어. 그래서 내 웹앱 전체를 Apps Script 안으로 옮기려고 해.

- 아래에 붙인 내 웹앱 HTML 코드를 Apps Script의 index.html로 옮겨줘.
- Code.gs: doGet()으로 index.html을 보여 주고, save(data)와 load() 함수를 만들어줘.
- 저장할 것: [예: 메뉴 좋아요 / 투표 / 별점과 한 줄 평]
- 저장한 기록으로 보여 줄 것: [예: 인기 순위 / 결과 그래프 / 평균 별점]
- index.html에서는 google.script.run으로 save와 load를 불러줘.
- 시트는 SpreadsheetApp.getActiveSpreadsheet()의 'data' 시트를 써줘.
- 개인정보는 저장하지 않기, 한국어 주석 달기

[내 웹앱 코드]
(여기에 Canvas 코드 전체를 붙여 넣기)`;

export const P_DEBUG = `친구 리뷰를 반영해서 내 웹앱을 고쳐줘.

- 받은 리뷰: [리뷰를 붙여 넣기]
- 고칠 것 1: [ ]
- 고칠 것 2: [ ]
- 지금 생기는 오류(있으면): [오류 문구나 화면이 어떻게 이상한지]

고친 부분은 무엇을 왜 바꿨는지 짧게 알려 주고, 원래 기능은 그대로 두어줘.
Apps Script 코드도 바뀌었다면 '배포 → 배포 관리 → 연필(수정) → 버전: 새 버전 → 배포' 순서를 알려줘.`;

export const T_API = `지금 Canvas에 있는 내 웹앱을 API로 업그레이드해줘.

- 쓸 API: [API 이름] (설명 페이지: [링크])
- 인증키: [키 붙여넣기, 키가 필요 없으면 '없음'] (코드 맨 위 KEY 변수에 넣어줘)
- 받아올 정보: [예: 오늘 급식 / 내일 강수확률 / 이번 주 영화 순위]
- 화면에 보여 줄 방법: [예: 카드로 / 표로 / 순위로]
- 이 정보로 새로 생길 기능: [예: 우산 자동 체크 / 알레르기 경고]
- 받아오기에 실패하면 "지금은 정보를 못 불러왔어요"라고 보여 주고, 예시 데이터로 화면은 그대로 보여줘.
- 원래 기능과 디자인은 그대로 두고, 화면 아래에 '데이터 출처'를 표시해줘.`;

export const T_FILE = `지금 Canvas에 있는 내 웹앱에, 첨부한 데이터 파일을 넣어서 업그레이드해줘.

- 파일: [어디]에서 내려받은 [무슨 데이터] (파일을 + → 파일 업로드로 첨부했어)
- 먼저 열 이름과 앞의 5줄을 보여 주고, 쓸 만한 열을 알려줘.
- 쓸 열: [예: 품목명, 배출방법]
- 검색·정렬 방법: [예: 이름으로 검색 / 지역별로 고르기 / 많은 순으로]
- 화면에 보여 줄 방법: [예: 검색 결과 카드 / 순위표 / 지도]
- 데이터에 없으면 "데이터에 없어요"라고 알려줘.
- 원래 기능과 디자인은 그대로 두고, 화면 아래에 '데이터 출처: 기관, 파일 이름, 기준일'을 표시해줘.`;

export const T_SAVE = `지금 Canvas에 있는 내 웹앱에, 입력한 내용을 저장하고 다시 보여 주는 기능을 붙여줘.

- 저장소: Apps Script 웹 앱 주소 [https://script.google.com/macros/s/…/exec]
- 저장할 것: [예: 별점과 한 줄 평 / 투표한 메뉴]  (이름·전화번호 같은 개인정보는 저장하지 않기)
- 저장한 기록으로 보여 줄 것: [예: 평균 별점 / 인기 순위 / 최근 기록 10개]
- 저장 중·저장 완료·실패를 화면에 보여줘.
- 원래 기능과 디자인은 그대로 둬줘.
(Apps Script 코드가 아직 없으면 오른쪽 '실습 5 · 저장 붙이기'의 A안 프롬프트부터!)`;

export const T_EX_FILE = `지금 Canvas에 있는 내 분리배출 웹앱에, 첨부한 데이터 파일을 넣어서 업그레이드해줘.

- 파일: 공공데이터포털에서 내려받은 '재활용가능 자원(용품) 정보' CSV
- 먼저 열 이름과 앞의 5줄을 보여 주고, 쓸 만한 열을 알려줘.
- 쓸 열: 품목명, 분류, 배출방법
- 검색·정렬 방법: 품목 이름 검색(일부만 써도 찾기), 분류 버튼(플라스틱·종이·캔·유리)
- 화면에 보여 줄 방법: 품목마다 큰 카드에 배출 방법
- 데이터에 없으면 "데이터에 없어요"라고 알려 주고 비슷한 품목을 추천해줘.
- 원래 기능과 디자인은 그대로 두고, 화면 아래에 '데이터 출처: 공공데이터포털, 파일 이름, 기준일'을 표시해줘.`;

export const T_EX_API = `지금 Canvas에 있는 내 '집에서 할 것 추천' 웹앱을 API로 업그레이드해줘.

- 쓸 API: 영화진흥위원회 KOBIS 일별 박스오피스 (설명 페이지: https://www.kobis.or.kr)
- 인증키: [KOBIS에서 받은 키] (코드 맨 위 KEY 변수에 넣어줘)
- 받아올 정보: 어제 박스오피스 1~10위 영화 제목, 개봉일, 관객 수
- 화면에 보여 줄 방법: '요즘 인기 영화' 칸에 순위 카드로
- 이 정보로 새로 생길 기능: '영화 볼래' 버튼을 누르면 순위 중 하나를 골라 추천
- 받아오기에 실패하면 "지금은 정보를 못 불러왔어요"라고 보여 주고, 예시 데이터로 화면은 그대로 보여줘.
- 원래 기능과 디자인은 그대로 두고, 화면 아래에 '데이터 출처'를 표시해줘.`;

// 주제별 데이터·API 찾는 곳 (2일차 앱 리뷰에서 추천한 곳)
const DATA_LINKS = [
  ["🏫 급식·시간표·학사일정: NEIS", "https://open.neis.go.kr/portal/mainPage.do"],
  ["🗂️ 날씨·버스·음식점·분리배출: 공공데이터포털", "https://www.data.go.kr"],
  ["🌦️ 날씨(키 없음): Open-Meteo", "https://open-meteo.com"],
  ["🍊 제주 맛집·관광지: 비짓제주", "https://api.visitjeju.net"],
  ["🗺️ 지도·장소·길찾기: 카카오", "https://developers.kakao.com"],
  ["🎬 영화 순위: KOBIS", "https://www.kobis.or.kr"],
  ["🍿 영화·애니 포스터: TMDB", "https://www.themoviedb.org"],
  ["🎵 노래·가수: Last.fm", "https://www.last.fm/api"],
  ["❓ 퀴즈 문제(키 없음): Open Trivia DB", "https://opentdb.com"],
  ["🧭 직업·학과: 커리어넷", "https://www.career.go.kr"],
  ["📈 청소년 통계: KOSIS", "https://kosis.kr"]
];

export const ACT3 = {
  "r-words": {
    type: "words", title: "활동 1 · 어제 배운 것 다 적기", max: 8,
    q: "어제 배운 것, 해 본 것, 기억나는 말을 생각나는 대로 적어요. 쉼표(,)나 줄바꿈으로 나눠요.",
    ph: "예: 웹앱, HTML, 탑다운, Canvas"
  },
  "ext-quiz": {
    type: "quiz", title: "확장자 퀴즈 · 이 파일은 무엇으로 열까?", items: [
      { id: "e1", kind: "radio", q: "1. 숙제.hwp (또는 .hwpx) 를 열 프로그램은?", opts: ["계산기", "카카오톡", "한글(한컴오피스)", "그림판"], answer: 2 },
      { id: "e2", kind: "radio", q: "2. 발표.pptx 를 열 프로그램은?", opts: ["계산기", "PowerPoint·Google 슬라이드", "메모장", "음악 플레이어"], answer: 1 },
      { id: "e3", kind: "radio", q: "3. 성적.xlsx 를 열 프로그램은?", opts: ["그림판", "동영상 플레이어", "한글", "Excel·Google 시트"], answer: 3 },
      { id: "e4", kind: "radio", q: "4. 여행.jpg / 캡처.png 는 어떤 파일일까?", opts: ["웹페이지", "사진·그림", "노래", "동영상"], answer: 1 },
      { id: "e5", kind: "radio", q: "5. 체육대회.mp4 를 열면 무엇이 나올까?", opts: ["노래만 들린다", "동영상이 재생된다", "표가 나온다", "글자 문서가 열린다"], answer: 1 },
      { id: "e6", kind: "radio", q: "6. 자료모음.zip 은?", opts: ["글자만 있는 문서", "웹페이지", "여러 파일을 하나로 묶은 압축 파일", "사진 한 장"], answer: 2 },
      { id: "e7", kind: "radio", q: "7. 메모장에 HTML 코드를 쓰고 'hello.txt'로 저장했다. 더블클릭하면?", opts: ["브라우저에서 웹페이지로 보인다", "메모장으로 열려 코드 글자만 보인다"], answer: 1 },
      { id: "e8", kind: "radio", q: "8. 웹페이지로 열리게 하려면 파일 이름 끝을 무엇으로 바꿔야 할까?", opts: [".hwp", ".pdf", ".zip", ".html"], answer: 3 },
      { id: "e9", kind: "radio", q: "9. 파일 이름이 'hello'로만 보이고 끝(.txt)이 안 보인다. 왜일까?", opts: ["컴퓨터가 확장자를 숨기고 있어서 (보기 설정에서 켤 수 있다)", "확장자가 없는 파일이라서", "파일이 고장 나서"], answer: 0 }
    ]
  },
  "y-apps": {
    type: "showcase", title: "어제 만든 웹앱과 리뷰", fromDay: "day2", from: "m-share", reviews: "m-review",
    text: "어제 친구들이 만든 웹앱이에요. 내 웹앱을 다시 열어서 어제 적은 내용이 남아 있는지도 확인해 봐요."
  },
  "y-check": { type: "vote", title: "어제 내 웹앱에 적은 내용, 오늘도 보이나요?", q: "내 웹앱을 다시 열어 봤더니…", opts: ["그대로 있다", "사라졌다", "입력하는 칸이 없었다", "앱이 안 열린다"] },

  "case-meal": { type: "links", title: "사례 · 급식과 시간표 웹앱", links: [["급식·시간표 웹앱 사례 열기", "https://share.gemini.google/JyMfU2J6myWI"]] },
  "x1-neis": { type: "links", title: "NEIS 교육정보 개방 포털", links: [["NEIS 교육정보 개방 포털 열기", "https://open.neis.go.kr/portal/mainPage.do"]] },
  "x1-prompt": {
    type: "keyprompt", title: "실습 1 · NEIS 급식·시간표 웹앱", text: P_NEIS, keyLabel: "NEIS 인증키",
    links: [["Gemini 열기", "https://gemini.google.com"], ["NEIS 교육정보 개방 포털", "https://open.neis.go.kr/portal/mainPage.do"]],
    note: "학교 이름 칸에 '제주대학교사범대학부설중학교'를 넣어 보세요. 화면이 하얗거나 오류가 나면 Canvas에 \"오류를 고쳐 줘\"라고 보내요."
  },
  "x1-share": {
    type: "link", title: "실습 1 · 내 급식·시간표 웹앱 제출", allowCode: true,
    label: "내 급식·시간표 웹앱 링크 (Gemini 공유 링크)",
    codeLabel: "공유 링크를 못 만들었으면: 코드를 붙여 넣거나 HTML 파일을 올려요",
    gallery: true, galleryTitle: "친구들의 급식·시간표 웹앱 (눌러서 열기)"
  },
  "api-quiz": {
    type: "quiz", title: "API 이해 퀴즈", items: [
      { id: "a1", kind: "radio", q: "1. API를 가장 잘 설명한 것은?", opts: ["프로그램끼리 정해진 방식으로 데이터를 주고받는 창구", "인터넷을 빠르게 해 주는 장치", "웹페이지를 꾸미는 언어", "앱을 설치하는 프로그램"], answer: 0 },
      { id: "a2", kind: "radio", q: "2. 인증키(API 키)와 가장 비슷한 것은?", opts: ["도서관 회원증", "교과서", "급식 메뉴판", "출석부"], answer: 0 },
      { id: "a3", kind: "radio", q: "3. 급식 웹앱의 데이터 흐름으로 알맞은 순서는?", opts: ["학교 입력 → 웹앱이 NEIS에 요청 → NEIS가 응답(JSON) → 화면에 메뉴", "NEIS가 응답 → 학교 입력 → 화면에 메뉴 → 요청", "화면에 메뉴 → 학교 입력 → 요청 → 응답"], answer: 0 },
      { id: "a4", kind: "radio", q: "4. NEIS가 'INFO-200 해당하는 데이터가 없습니다'라고 답했다. 무슨 뜻일까?", opts: ["그날은 정보가 없다 (주말·방학)", "인증키가 틀렸다", "인터넷이 끊겼다"], answer: 0 },
      { id: "a5", kind: "radio", q: "5. 매일 바뀌는 급식은 API로 받는다. 1년에 한두 번 바뀌는 분리배출 품목표는?", opts: ["파일로 한 번 내려받아 쓰는 게 편하다", "1초마다 API로 받아야 한다"], answer: 0 },
      { id: "a6", kind: "radio", q: "6. 공유 링크로 퍼지는 웹앱 코드에 인증키를 넣으면?", opts: ["코드를 열어 본 누구나 키를 볼 수 있다", "키가 자동으로 숨겨진다"], answer: 0 }
    ]
  },
  "x2-prompt": {
    type: "keyprompt", title: "실습 2 · 기상청 날씨로 준비물 알림 웹앱", text: P_WEATHER, keyLabel: "기상청 단기예보 인증키 (Decoding)",
    links: [["날씨 웹앱 예시 열기", "https://share.gemini.google/o5jYDNzhgpoN"], ["Gemini 열기", "https://gemini.google.com"], ["공공데이터포털", "https://www.data.go.kr"]],
    note: "기상청 서버가 Canvas에서 막히면 앱이 알아서 Open-Meteo로 바꿔요. 화면 아래 '데이터 출처'를 확인해 보세요."
  },
  "x2-share": {
    type: "link", title: "실습 2 · 내 날씨 준비물 웹앱 제출", allowCode: true,
    label: "내 날씨 준비물 웹앱 링크 (Gemini 공유 링크)",
    codeLabel: "공유 링크를 못 만들었으면: 코드를 붙여 넣거나 HTML 파일을 올려요",
    gallery: true, galleryTitle: "친구들의 날씨 준비물 웹앱 (눌러서 열기)"
  },
  "x3-prompt": {
    type: "copy", title: "실습 3 · 내려받은 공공데이터로 웹앱 만들기", texts: [
      ["예시: 분리배출 검색 웹앱 (8번 친구 웹앱 업그레이드)", P_FILE],
      ["내 웹앱에 파일 데이터 붙이기", P_FILE_MINE]
    ], links: [["예시 파일: 재활용가능 자원(용품) 정보", "https://www.data.go.kr/data/15088187/fileData.do"], ["공공데이터포털 '분리배출' 검색", "https://www.data.go.kr/tcs/dss/selectDataSetList.do?keyword=%EB%B6%84%EB%A6%AC%EB%B0%B0%EC%B6%9C"], ["제주데이터허브", "https://www.jejudatahub.net"], ["Gemini 열기", "https://gemini.google.com"], ...DATA_LINKS]
  },
  "x3-share": {
    type: "link", title: "실습 3 · 내가 쓸 공공데이터 찾기", label: "내 웹앱에 쓸 데이터 페이지 링크 (공공데이터포털, 제주데이터허브, KOSIS 등)", gallery: true, galleryTitle: "친구들이 찾은 데이터", links: DATA_LINKS
  },

  "db-quiz": {
    type: "quiz", title: "데이터베이스·웹호스팅 퀴즈", items: [
      { id: "b1", kind: "radio", q: "1. 새로고침해도 남고 친구 컴퓨터에서도 보이게 하려면?", opts: ["데이터베이스에 저장한다", "화면에만 보여 준다", "글씨를 크게 한다"], answer: 0 },
      { id: "b2", kind: "radio", q: "2. 브라우저의 localStorage에 저장하면?", opts: ["내 브라우저에서만 남는다", "우리 반 모두가 본다"], answer: 0 },
      { id: "b3", kind: "radio", q: "3. 웹호스팅이란?", opts: ["내 HTML 파일을 늘 켜져 있는 컴퓨터에 올려 주소를 받는 것", "HTML을 그림으로 바꾸는 것", "인터넷 요금제"], answer: 0 },
      { id: "b4", kind: "radio", q: "4. HTML 파일을 올려 웹 주소를 받는 서비스가 아닌 것은?", opts: ["Netlify Drop", "GitHub Pages", "tiiny.host", "카카오톡 나에게 보내기"], answer: 3 },
      { id: "b5", kind: "radio", q: "5. Google 시트를 데이터베이스로 쓸 때 시트의 한 줄(행)은?", opts: ["저장된 기록 하나", "웹앱 화면 한 장", "API 키"], answer: 0 },
      { id: "b6", kind: "radio", q: "6. Apps Script 코드를 고친 뒤 웹앱 주소에 반영하려면?", opts: ["배포 관리 → 새 버전으로 배포", "저장만 하면 끝", "시트 이름을 바꾼다"], answer: 0 },
      { id: "b7", kind: "check", q: "7. 상담 예약 앱에서 받지 말아야 할 정보를 모두 고르세요.", opts: ["상담 주제", "원하는 시간", "전화번호", "집 주소"], answer: [2, 3] }
    ]
  },
  "x4-prompt": {
    type: "copy", title: "실습 4 · 진로상담 예약 앱 (Apps Script)", text: P_BOOK,
    links: [["상담 예약 앱 예시 열기", "https://script.google.com/macros/s/AKfycbwt0pLm0smsyzrwe8q40RivOLgrYtyQVNXwqLY5qGR3LnZL25FylXCETrBsVp-6wgWBOg/exec"], ["새 Google 시트", "https://sheets.new"], ["Gemini 열기", "https://gemini.google.com"]]
  },
  "x4-share": {
    type: "link", title: "실습 4 · 상담 예약 앱 주소 제출", label: "Apps Script 웹 앱 주소 (https://script.google.com/macros/s/.../exec)",
    match: /^https:\/\/script\.google\.com\//, gallery: true, galleryTitle: "친구들의 예약 앱 (눌러서 예약해 보기)",
    reviewAs: "x4-review", reviewTitle: "👇 친구 예약 앱에 예약해 보고 바로 리뷰 남기기"
  },
  "x4-review": { type: "review", title: "친구 예약 앱 리뷰", from: "x4-share", count: 2, emojis: ["👍", "😍", "🤩", "💡", "😂", "🔧"] },
  "x5-tpl": {
    type: "copy", title: "실습 5 · 내 웹앱 고치기 프롬프트 틀", texts: [
      ["① API로 받아오기 틀", T_API],
      ["② 데이터 파일 붙이기 틀", T_FILE],
      ["③ 입력 저장하기 틀", T_SAVE],
      ["예시 · 분리배출 앱 + 공공데이터 파일", T_EX_FILE],
      ["예시 · 영화 추천 앱 + KOBIS API", T_EX_API]
    ], links: [["Gemini 열기", "https://gemini.google.com"], ...DATA_LINKS]
  },
  "x5-save": {
    type: "copy", title: "실습 5 · 내 웹앱에 저장 붙이기", texts: [
      ["A안 · Canvas 웹앱 + Apps Script 저장소", P_SAVE_A],
      ["B안 · 학교 계정이 막히면: 내 웹앱을 Apps Script 안으로 옮기기", P_SAVE_B]
    ], links: [["새 Google 시트", "https://sheets.new"], ["Gemini 열기", "https://gemini.google.com"], ...DATA_LINKS],
    info: ["🤖 AI 모델 API는?", `AI에게 질문을 보내고 답을 받는 창구도 있어요. (예: Google AI Studio의 Gemini API)
이것도 회원증처럼 API 키가 있어야 써요.

그런데 우리는 이 창구를 직접 쓰지 않아요.
· 이용 약관상 만 18세 이상만 키를 받을 수 있어요.
· HTML 코드에 키를 넣으면 코드를 연 누구나 키를 볼 수 있어요.

대신 우리는 키 없이 Gemini Canvas 안에서 되는 AI 기능을 써요. Canvas에 "AI 기능을 넣어 줘"라고 요청해 보세요.`]
  },
  "flow": {
    type: "form", title: "활동 2 · 내 웹앱 데이터 흐름 점검", wall: true, fields: [
      { id: "state", q: "지금 내 웹앱의 연동 상태", kind: "radio", opts: ["외부 데이터 + 저장 둘 다", "외부 데이터만", "저장만", "아직 못 했다"] },
      { id: "input", q: "① 입력: 사용자가 넣는 것", ph: "예: 학교 이름, 학년·반, 좋아요 버튼" },
      { id: "ext", q: "② 외부 데이터: 어디서 무엇을 받아오나 (API / 파일)", ph: "예: NEIS API로 급식과 시간표", optional: true },
      { id: "save", q: "③ 저장: 무엇을 어디에 저장하나", ph: "예: 메뉴별 좋아요를 Google 시트에", optional: true },
      { id: "use", q: "④ 활용: 저장한 기록으로 주는 서비스", ph: "예: 우리 반 인기 메뉴 순위", optional: true },
      { id: "show", q: "⑤ 화면: 사용자가 결과로 보는 것", ph: "예: 오늘 급식 카드, 알레르기 경고, 인기 순위" }
    ]
  },
  "x5-share": {
    type: "link", title: "실습 5 · 업그레이드한 내 웹앱 제출", allowCode: true,
    label: "내 웹앱 링크 (Gemini 공유 링크 또는 Apps Script 웹 앱 주소)",
    codeLabel: "연동을 못 했으면: 코드를 붙여 넣거나 HTML 파일을 올려 결과물만 보여 줘요",
    gallery: true, galleryTitle: "친구들의 업그레이드 웹앱"
  },
  "review": {
    type: "review", title: "친구 웹앱 체험하고 리뷰 남기기", from: "x5-share", count: 3,
    emojis: ["👍", "😍", "🤩", "💡", "😂", "🔧"]
  },
  "debug": {
    type: "copy", title: "마지막 디버깅 · 리뷰 반영 프롬프트", text: P_DEBUG
  },
  "redeploy": { type: "vote", title: "Apps Script 새 버전 배포 해 봤나요?", q: "코드를 고치고 '배포 관리 → 새 버전'으로 다시 배포했더니…", opts: ["주소 그대로, 고친 게 반영됐다", "반영이 안 됐다", "Apps Script를 안 썼다"] },
  "pitch": { type: "pitch", title: "발표 자료 만들기 (리뷰 반영 포함)", flowFrom: "flow", linkFrom: "x5-share", fixFrom: "fixlist" },
  "pitch-nlm": {
    type: "image", title: "(선택) NotebookLM 인포그래픽 올리기", label: "NotebookLM에서 다운로드한 인포그래픽 이미지",
    gallery: true, galleryTitle: "친구들의 발표 인포그래픽 (누르면 크게)"
  },
  "postsurvey": { type: "extsurvey", title: "사후 설문", word: "사후 설문", url: "https://newsac.kosac.re.kr/public/survey" },
  "fixlist": {
    type: "form", title: "리뷰 보고 고칠 점 적기", wall: true, fields: [
      { id: "got", q: "① 친구 리뷰 중 고칠 만한 것", ph: "예: 글씨가 작다, 버튼이 어디 있는지 모르겠다" },
      { id: "fix", q: "② 그래서 고친 것 (또는 고칠 것)", ph: "예: 메뉴 글씨를 키우고 버튼 색을 바꿨다" },
      { id: "done", q: "③ 지금 상태", kind: "radio", opts: ["고쳤다", "고치는 중", "다음에 고칠 것"] }
    ]
  },
  "face-real": { type: "links", title: "어느 얼굴이 진짜일까?", links: [["Which Face Is Real 열기", "https://www.whichfaceisreal.com"]] },
  "fake-post": { type: "fakepost", title: "역대급 생성형 AI 가짜뉴스 대회 · 사례 올리기", noScore: true, voteAs: "fake-vote" },
  "fake-vote": { type: "fakevote", title: "역대급 가짜뉴스 투표", from: "fake-post", noScore: true },
  "kahoot": { type: "links", title: "카훗", links: [["kahoot.it 열기", "https://kahoot.it"]] },
  "awards": { type: "awards", title: "시상식 · 성실상·카훗", fixedToday: [["3", 13], ["10", 13], ["7", 11], ["22", 11]] },
  "awards2": { type: "awards", title: "시상식 · 가짜뉴스 대회", fakeOnly: true, fakeFrom: "fake-post", fakeVote: "fake-vote", fakeCount: 1 }
};
