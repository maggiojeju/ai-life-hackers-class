// 2일차 슬라이드별 웹앱 활동. 슬라이드 순서는 slides/day2/deck.json에 있습니다.

const CONCEPTS = ["인터넷", "웹", "브라우저", "웹페이지", "웹사이트", "앱", "웹앱"];
const APP_TYPES = ["소개 페이지", "퀴즈·테스트", "계산기·추천기", "지도 앱", "대시보드", "제보·게시판", "체크리스트·기록", "투표·신청"];
const UI_TERMS = ["헤더", "푸터", "카드", "모달", "토글", "드롭다운", "탭", "반응형"];
const IMG_WORDS = ["클로즈업", "익스트림 롱 샷", "로우 앵글", "탑다운(버즈아이)", "골든 아워", "역광", "네온 라이트"];
const CHANGED = ["샷 크기", "카메라 앵글", "조명·시간대", "화풍(스타일)"];
const CAUSE = ["원인이라고 말할 수 있다", "함께 움직였을 뿐일 수 있다"];

export const ACT2 = {
  "r-words": {
    type: "words", title: "어제 배운 것 다 적기", max: 8,
    q: "어제 배운 것, 해 본 것, 기억나는 말을 생각나는 대로 적어요. 쉼표(,)나 줄바꿈으로 나눠요.",
    ph: "예: 구글 렌즈, 세로축 자르기, 다크패턴"
  },
  "good": {
    type: "form", title: "실습 1 · 최고의 문제 해결 사례", wall: true, fields: [
      { id: "prob", q: "해결하려는 문제는 무엇이었나요?", ph: "예: 횡단보도에서 휴대폰을 보다 신호를 놓친다" },
      { id: "out", q: "결과물은 무엇이었나요?", ph: "예: 바닥 신호등" },
      { id: "good", q: "어떤 점이 좋았나요?", ph: "예: 고개를 숙여도 신호가 보여서 사람 행동을 바꾸지 않아도 됐다", kind: "long" }
    ]
  },
  "c-corr": {
    type: "quiz", title: "원인일까, 함께 움직였을 뿐일까?", items: [
      { id: "k1", kind: "radio", q: "1. 아이스크림이 많이 팔리는 달에 물놀이 사고도 많다. → 아이스크림 때문에 사고가 난다?", opts: CAUSE, answer: 1 },
      { id: "k2", kind: "radio", q: "2. 편의점이 늘어난 해에 출생아 수가 줄었다. → 편의점 때문에 아기가 줄었다?", opts: CAUSE, answer: 1 },
      { id: "k3", kind: "radio", q: "3. 비가 많이 온 날 우산이 많이 팔렸다. → 비 때문에 우산이 팔렸다?", opts: CAUSE, answer: 0 },
      { id: "k4", kind: "radio", q: "4. 게임을 오래 하는 학생일수록 잠을 적게 잔다. → 게임 때문에 잠이 줄었다?", opts: CAUSE, answer: 1 }
    ]
  },
  "worst": {
    type: "form", title: "실습 2 · 최악의 문제 해결 사례", wall: true, fields: [
      { id: "prob", q: "문제 설정: 무엇을 문제라고 했나요?", ph: "예: 청소년이 밤늦게 게임을 해서 잠이 부족하다" },
      { id: "cause", q: "원인 분석: 원인을 무엇이라고 봤나요? 맞는 분석이었을까요?", ph: "예: 게임이 원인이라고 봤지만 학원·스트레스 같은 다른 원인도 있었다", kind: "long" },
      { id: "sol", q: "해결 방법: 무엇을 했고, 다른 방법은 없었을까요?", ph: "예: 자정 이후 접속 차단 → 다른 방법: 수면 교육, 등교 시간 조정", kind: "long" },
      { id: "src", q: "읽은 자료의 출처 (기관·언론사, 날짜 또는 링크)", ph: "예: 서울신문 2024.9.4" }
    ]
  },

  "c-quiz": {
    type: "quiz", title: "웹 개념 퀴즈", items: [
      { id: "w1", kind: "radio", q: "1. 전 세계 컴퓨터를 서로 이어 놓은 거대한 통신망", opts: CONCEPTS, answer: 0 },
      { id: "w2", kind: "radio", q: "2. 인터넷 위에서 링크로 문서를 이어 보는 서비스 (www)", opts: CONCEPTS, answer: 1 },
      { id: "w3", kind: "radio", q: "3. 주소를 넣으면 웹페이지를 불러와 보여 주는 프로그램 (크롬, 엣지)", opts: CONCEPTS, answer: 2 },
      { id: "w4", kind: "radio", q: "4. 주소 하나로 열리는 화면 한 장 (HTML 파일 하나)", opts: CONCEPTS, answer: 3 },
      { id: "w5", kind: "radio", q: "5. 학교 누리집처럼 여러 페이지를 한 주소 아래 묶은 것", opts: CONCEPTS, answer: 4 },
      { id: "w6", kind: "radio", q: "6. 앱스토어에서 내려받아 휴대폰에 설치해서 쓰는 프로그램", opts: CONCEPTS, answer: 5 },
      { id: "w7", kind: "radio", q: "7. 설치 없이 브라우저에서 열어 입력하면 반응하는 프로그램", opts: CONCEPTS, answer: 6 },
      { id: "w8", kind: "radio", q: "8. 다음 중 웹앱에 가장 가까운 것은?", opts: ["신문 기사 한 편", "학교 누리집 전체", "구글 문서", "휴대폰 사진첩"], answer: 2 },
      { id: "w9", kind: "radio", q: "9. 인터넷과 웹은 같은 말이다.", opts: ["O", "X"], answer: 1 }
    ]
  },
  "h-notepad": {
    type: "code", title: "실습 1 · 바로 써 보는 웹페이지", text: "여기에 아무 말이나 자유롭게 써 보세요.\n줄을 바꿔도 화면에서는 한 줄로 붙어 나올까요?\n"
  },
  "h-tags": { type: "code", title: "실습 2 · 태그 넣어 보기", fromPre: true, gallery: true, galleryTitle: "친구들의 웹페이지" },
  "h-color": {
    type: "code", title: "실습 3 · 인사하는 고양이 색칠하기", file: "assets/day2/hello-cat.html", gallery: true, galleryTitle: "친구들의 고양이",
    links: [["색상표 열기", "https://wepplication.github.io/tools/colorPicker/"]]
  },
  "h-color-up": { type: "image", title: "(선택) 내 고양이 화면 캡처 올리기", label: "브라우저 화면 캡처 (Windows: Win + Shift + S)", gallery: true, galleryTitle: "친구들의 고양이 (누르면 크게)" },
  "h-clicker": {
    type: "code", title: "실습 4 · 귤 따기 클리커 고치기", file: "assets/day2/clicker.html", gallery: true, galleryTitle: "친구들의 클리커",
    text2: { q: "무엇을 바꿨나요? (한 번 누를 때 점수, 목표, 색 등)", ph: "예: 한 번에 +5, 목표 100개, 배경은 하늘색" },
    links: [["색상표 열기", "https://wepplication.github.io/tools/colorPicker/"]]
  },
  "h-clicker-up": {
    type: "image", title: "(선택) 내 클리커 화면 캡처 올리기", label: "고친 클리커 화면 캡처", gallery: true, galleryTitle: "친구들의 클리커",
    text: { q: "무엇을 바꿨나요? (한 번 누를 때 점수, 목표, 색 등)", ph: "예: 한 번에 +5, 목표 100개, 배경은 하늘색" }
  },

  "v-words": {
    type: "quiz", title: "어떤 단어일까?", items: [
      { id: "i1", kind: "radio", q: "1. 얼굴만 화면 가득 크게", opts: IMG_WORDS, answer: 0 },
      { id: "i2", kind: "radio", q: "2. 인물은 아주 작게, 배경은 아주 넓게", opts: IMG_WORDS, answer: 1 },
      { id: "i3", kind: "radio", q: "3. 아래에서 올려다봐서 크고 강해 보이게", opts: IMG_WORDS, answer: 2 },
      { id: "i4", kind: "radio", q: "4. 바로 위에서 내려다보는 지도 같은 시점", opts: IMG_WORDS, answer: 3 },
      { id: "i5", kind: "radio", q: "5. 해 질 녘의 따뜻한 주황빛", opts: IMG_WORDS, answer: 4 },
      { id: "i6", kind: "radio", q: "6. 인물 뒤에서 빛이 비쳐 윤곽만 빛난다", opts: IMG_WORDS, answer: 5 }
    ]
  },
  "v-quiz": {
    type: "quiz", title: "어떤 단어 하나가 바뀌었을까?", items: [
      { id: "d1", kind: "radio", q: "1번 그림", img: "assets/day2/var-1.jpg", opts: CHANGED, answer: 0 },
      { id: "d2", kind: "radio", q: "2번 그림", img: "assets/day2/var-2.jpg", opts: CHANGED, answer: 1 },
      { id: "d3", kind: "radio", q: "3번 그림", img: "assets/day2/var-3.jpg", opts: CHANGED, answer: 2 },
      { id: "d4", kind: "radio", q: "4번 그림", img: "assets/day2/var-4.jpg", opts: CHANGED, answer: 3 }
    ]
  },
  "v-make": {
    type: "image", title: "실습 5 · 똑같이 그려 보기", ref: "assets/day2/target-topdown.jpg", refLabel: "목표 그림",
    label: "Gemini로 만든 내 그림", gallery: true, galleryTitle: "친구들의 그림과 프롬프트",
    text: { q: "내가 쓴 프롬프트", ph: "예: 픽셀 아트, 탑다운(버즈아이) 시점, 밤 골목 한가운데 서 있는 노란 후드티 로봇…", long: true },
    links: [["Gemini 열기", "https://gemini.google.com"]]
  },
  "w-types": {
    type: "links", title: "웹앱 예시 열어 보기", links: [
      ["역사의 갈림길 · 한국 현대사 시뮬레이션", "https://kimnaryeong1001-lab.github.io/korean-simulation/"],
      ["음악 링크 페이지 (Canva 사이트)", "https://jinnaa2.my.canva.site/cute-music-link"],
      ["잠그미 앱 · 개인정보 동의와 첫 화면 (Canva 사이트)", "https://jinnaa2.my.canva.site/11612"]
    ]
  },
  "w-guess": {
    type: "quiz", title: "이 화면은 어떤 웹앱일까?", items: [
      { id: "g1", kind: "radio", q: "1. 문항 · 보기 4개 · 점수", opts: APP_TYPES, answer: 1 },
      { id: "g2", kind: "radio", q: "2. 배경 그림 위 마커 · 필터 버튼", opts: APP_TYPES, answer: 3 },
      { id: "g3", kind: "radio", q: "3. 큰 그림 · 소개 글 · 참여 버튼", opts: APP_TYPES, answer: 0 },
      { id: "g4", kind: "radio", q: "4. 요약 숫자 카드 · 차트", opts: APP_TYPES, answer: 4 },
      { id: "g5", kind: "radio", q: "5. 입력창 · 글 목록 · 좋아요", opts: APP_TYPES, answer: 5 },
      { id: "g6", kind: "radio", q: "6. 진행률 막대 · 체크박스 목록", opts: APP_TYPES, answer: 6 }
    ]
  },
  "w-terms-quiz": {
    type: "quiz", title: "화면 용어 퀴즈", items: [
      { id: "t1", kind: "radio", q: "1. 맨 위에 앱 이름과 메뉴가 있는 줄", opts: UI_TERMS, answer: 0 },
      { id: "t2", kind: "radio", q: "2. 버튼을 누르면 화면 위에 뜨는 작은 창", opts: UI_TERMS, answer: 3 },
      { id: "t3", kind: "radio", q: "3. 켜기/끄기 스위치", opts: UI_TERMS, answer: 4 },
      { id: "t4", kind: "radio", q: "4. 눌러서 여러 보기 중 하나를 고르는 목록", opts: UI_TERMS, answer: 5 },
      { id: "t5", kind: "radio", q: "5. 휴대폰에서도 화면이 알맞게 바뀌는 것", opts: UI_TERMS, answer: 7 },
      { id: "t6", kind: "radio", q: "6. 정보를 담은 네모난 상자", opts: UI_TERMS, answer: 2 },
      { id: "t7", kind: "radio", q: "7. 눌러서 같은 자리의 화면을 바꾸는 버튼 줄", opts: UI_TERMS, answer: 6 }
    ]
  },
  "plan": {
    type: "form", title: "실습 6 · 내 웹앱 계획 초안", wall: true, fields: [
      { id: "prob", q: "해결하고 싶은 문제 (누가, 어디서, 무엇이 불편한가)", ph: "예: 우리 반 친구들이 분리배출 방법을 헷갈려 아무 데나 버린다", kind: "long" },
      { id: "cause", q: "원인은 무엇일까? (추측이어도 좋아요)", ph: "예: 분리배출 표시가 작고 품목이 너무 많다", kind: "long" },
      { id: "sol", q: "해결 방법: 어떤 웹앱을 만들까?", ph: "예: 물건 이름을 고르면 버리는 법을 알려 주는 퀴즈형 웹앱" },
      { id: "type", q: "웹앱 유형", kind: "radio", opts: APP_TYPES }
    ]
  },

  "s-script": {
    type: "link", title: "실습 7 · 내 설문 만들고 응답 링크 제출", copyPre: true, label: "Google Forms 응답 링크 (https://docs.google.com/forms/...)",
    match: /^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//,
    links: [["Gemini", "https://gemini.google.com"], ["Apps Script", "https://script.google.com"]]
  },
  "s-answer": { type: "answer", title: "친구 설문에 응답하기", from: "s-script", count: 3 },

  "n-nlm": { type: "copy", title: "실습 8 · 인포그래픽 요청문 복사", links: [["NotebookLM 열기", "https://notebooklm.google.com"]] },
  "n-share": { type: "image", title: "실습 8 · 인포그래픽 올리기", label: "NotebookLM에서 다운로드한 인포그래픽 이미지", gallery: true, galleryTitle: "친구들의 인포그래픽 (누르면 크게)" },
  "m-canvas": { type: "copy", title: "실습 9 · 웹앱 프롬프트 틀 복사", links: [["Gemini 열기", "https://gemini.google.com"]] },
  "m-share": {
    type: "link", title: "실습 10 · 내 웹앱 제출 (링크 또는 코드)", label: "Gemini 공유 링크 (https://gemini.google.com/share/... 또는 g.co/gemini/share/...)", allowCode: true,
    match: /^https:\/\/(gemini\.google\.com\/share|g\.co\/gemini\/share|share\.gemini\.google)\//, gallery: true, galleryTitle: "친구들의 웹앱 써 보기"
  },
  "m-save": { type: "vote", title: "새로고침해 봤나요?", q: "내 웹앱에 무언가 입력하고 새로고침했더니…", opts: ["입력한 게 그대로 있었다", "사라졌다", "입력하는 칸이 없다"] },
  "m-review": {
    type: "review", title: "친구 웹앱 리뷰하고 반응 남기기", from: "m-share", count: 3,
    emojis: ["👍", "😍", "🤩", "💡", "😂", "🔧"]
  },
  "kahoot": { type: "links", title: "카훗", links: [["kahoot.it 열기", "https://kahoot.it"]] }
};
