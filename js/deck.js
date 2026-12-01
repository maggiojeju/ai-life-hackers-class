// 슬라이드 순서와 슬라이드별 웹앱 활동을 정의합니다.
// 학생 화면, 대시보드, 관리 화면이 모두 이 파일을 함께 씁니다.

export const TECH = [
  "① 세로축 자르기", "② 세로축 늘리기·누르기", "③ 기간 골라 자르기", "④ 비율 무시",
  "⑤ 3D·면적 착시", "⑥ 이중 축", "⑦ 누적 합계"
];

const PICK_OPTS = ["단답형", "장문형", "객관식", "체크박스", "드롭다운", "선형 배율", "객관식 그리드", "체크박스 그리드"];
const FIX_OPTS = ["답을 정해 놓고 묻는다", "한 질문에 두 가지", "보기끼리 겹친다", "보기가 모자란다", "뜻이 사람마다 다르다", "필요 없는 개인정보"];
const VIZ_OPTS = ["막대", "꺾은선", "원", "산점도", "지도", "표"];
const MAKE_TYPES = ["렌즈", "사이트", "파일 형식", "정확한 문구", "논문"];

export const ACT = {
  padlet: { type: "links", title: "우리 반 Padlet", links: [["Padlet 열기", "https://숏.한국/인공지능/사대부중"]] },

  presurvey: {
    type: "survey", title: "사전 설문", items: [
      { id: "freq", kind: "radio", q: "AI(챗GPT, Gemini 등)를 얼마나 자주 쓰나요?", opts: ["거의 안 씀", "한 달에 몇 번", "일주일에 몇 번", "거의 매일"] },
      { id: "where", kind: "check", q: "AI를 어디에 써 봤나요? (모두 고르기)", opts: ["숙제·공부", "검색·궁금한 것", "그림·영상 만들기", "번역", "대화·고민 상담", "써 본 적 없음"] },
      { id: "word", kind: "text", q: "'AI' 하면 떠오르는 단어 하나" },
      { id: "web", kind: "radio", q: "웹페이지를 만들어 본 적이 있나요?", opts: ["없다", "따라 해 본 적 있다", "직접 만들어 봤다"] },
      { id: "conf", kind: "scale", q: "AI로 무언가를 만들 자신감은?", min: 1, max: 5, lo: "전혀 없다", hi: "아주 많다" },
      { id: "hope", kind: "long", q: "3일 동안 기대되는 것, 만들어 보고 싶은 것" }
    ]
  },

  "p1-what": {
    type: "quiz", title: "이것도 데이터일까?", items: [
      { id: "q1", kind: "check", q: "다음 중 데이터인 것을 모두 고르세요.", opts: ["급식 메뉴 사진", "내 하루 걸음 수", "유튜브 댓글", "친구 이름"], answer: [0, 1, 2, 3] }
    ]
  },
  "p1-ops": { type: "links", title: "구글 고급 검색", links: [["고급 검색 열기", "https://www.google.com/advanced_search"]] },
  "p1-lensquiz": {
    type: "search", title: "구글 렌즈 퀴즈", images: ["assets/lens-painting.jpg", "assets/lens-tower.jpg"],
    hint: "이미지를 우클릭 → 'Google로 이미지 검색'", items: [
      { id: "l1", q: "1. 왼쪽 그림의 작품 제목은?" },
      { id: "l2", q: "2. 이 그림을 도둑맞은 미술관의 이름은?" },
      { id: "l3", q: "3. 오른쪽 엑스포타워가 있는 도시는?" }
    ]
  },
  "p1-paper": { type: "links", title: "논문 검색", links: [["구글 학술검색", "https://scholar.google.co.kr"], ["RISS", "https://www.riss.kr"], ["KCI", "https://www.kci.go.kr"]] },
  "p1-contest": {
    type: "search", title: "검색왕 대회", speed: true, items: [
      { id: "q4", q: "4. 고급 검색(사이트): 제주도청 누리집의 일회용컵 보증금제 공식 글", ph: "글 제목" },
      { id: "q5", q: "5. 고급 검색(파일 형식): 제주 생활폐기물 통계가 담긴 PDF", ph: "파일 이름 또는 제목" },
      { id: "q6", q: "6. 정확한 문구: 2023년 제주 출생아 수와 그 출처", ph: "숫자와 출처 기관" },
      { id: "q7", q: "7. 논문: 청소년 수면과 스마트폰을 함께 다룬 논문 제목 + 발행 연도", ph: "논문 제목 (연도)" }
    ]
  },
  "p1-make": { type: "makequiz", title: "친구에게 문제 내기", types: MAKE_TYPES, solveCount: 3 },

  "p2-public": { type: "links", title: "공공데이터", links: [["공공데이터포털", "https://www.data.go.kr"], ["KOSIS", "https://kosis.kr"], ["제주데이터허브", "https://www.jejudatahub.net"]] },
  "p2-viz": {
    type: "quiz", title: "어떤 그래프가 맞을까?", items: [
      { id: "v1", kind: "radio", q: "제주 관광객 수의 10년 변화", opts: VIZ_OPTS, answer: 1 },
      { id: "v2", kind: "radio", q: "이번 달 급식 메뉴 종류별 비율", opts: VIZ_OPTS, answer: 2 },
      { id: "v3", kind: "radio", q: "공부 시간과 수면 시간의 관계", opts: VIZ_OPTS, answer: 3 },
      { id: "v4", kind: "radio", q: "읍면동별 버스 정류장 수", opts: VIZ_OPTS, answer: 4 }
    ]
  },
  "p2-news": { type: "vote", title: "이 기사, 믿나요?", q: "편의점이 늘어서 아기가 줄었다는 기사", opts: ["믿는다", "안 믿는다", "잘 모르겠다"] },
  "p2-same": { type: "vote", title: "보증금제, 어떻게 보이나요?", q: "매장 참여율 96.8% → 54.7%", opts: ["완전히 실패했다", "절반쯤 유지된다", "잘 모르겠다"] },
  "p2-media1": {
    type: "quiz", title: "사례 1 · 방송 여론조사", items: [
      { id: "imp", kind: "radio", q: "첫인상: 경기·세종의 차이가 서울보다 커 보이나요?", opts: ["커 보인다", "작아 보인다", "잘 모르겠다"], poll: true },
      { id: "tech", kind: "check", q: "쓰인 기법을 모두 고르세요.", opts: TECH, answer: [0, 3] }
    ]
  },
  "p2-media2": {
    type: "quiz", title: "사례 2 · 방송 원그래프", items: [
      { id: "imp", kind: "radio", q: "첫인상: 그래프만 보면 찬성은 대략 얼마?", opts: ["절반쯤", "3분의 2쯤", "80% 이상"], poll: true },
      { id: "tech", kind: "check", q: "쓰인 기법을 모두 고르세요.", opts: TECH, answer: [3] }
    ]
  },
  "p2-media3": {
    type: "quiz", title: "사례 3 · SNS 그래프", items: [
      { id: "imp", kind: "radio", q: "첫인상: 더 높아 보이는 점은?", opts: ["2.1% 점", "2.8% 점", "잘 모르겠다"], poll: true },
      { id: "tech", kind: "check", q: "쓰인 기법을 모두 고르세요.", opts: TECH, answer: [3] }
    ]
  },
  "p2-sheets": { type: "datacards", title: "데이터 카드" },
  "p2-mission": { type: "post", title: "왜곡 게시물 만들기" },

  "p3-game": { type: "hunt", title: "어떤 기법을 썼을까?", huntCount: 3 },
  "p3-pick": {
    type: "quiz", title: "알맞은 문항 유형은?", items: [
      { id: "k1", kind: "radio", q: "1. 버스를 타는 이유를 모두 골라 주세요", opts: PICK_OPTS, answer: 3 },
      { id: "k2", kind: "radio", q: "2. 몇 학년인가요?", opts: PICK_OPTS, answer: 2 },
      { id: "k3", kind: "radio", q: "3. 가장 자주 타는 노선 번호 (노선 수십 개)", opts: PICK_OPTS, answer: 4 },
      { id: "k4", kind: "radio", q: "4. 하루 버스 타는 시간(분), 우리 반 평균을 구하고 싶어요", opts: PICK_OPTS, answer: 0 },
      { id: "k5", kind: "radio", q: "5. 무료 버스 정책 만족도", opts: PICK_OPTS, answer: 5 },
      { id: "k6", kind: "radio", q: "6. 배차 간격·정류장 거리·혼잡도를 각각 괜찮음/보통/불편", opts: PICK_OPTS, answer: 6 },
      { id: "k7", kind: "radio", q: "7. 등교·하교·주말마다 타는 버스를 모두", opts: PICK_OPTS, answer: 7 },
      { id: "k8", kind: "radio", q: "8. 버스 정책에서 바꾸고 싶은 점을 자유롭게", opts: PICK_OPTS, answer: 1 }
    ]
  },
  "p3-fix": {
    type: "quiz", title: "이 질문의 문제는?", items: [
      { id: "f1", kind: "radio", q: "\"편리하고 저렴한 무료 버스를 이용하나요?\"", opts: FIX_OPTS, answer: 0 },
      { id: "f2", kind: "radio", q: "\"배차 간격과 정류장 위치에 만족하나요?\"", opts: FIX_OPTS, answer: 1 },
      { id: "f3", kind: "radio", q: "\"버스 타는 시간: 0~10분 / 10~20분 / 20~30분\"", opts: FIX_OPTS, answer: 2 },
      { id: "f4", kind: "radio", q: "\"학교에 오는 방법: 버스 / 자가용\"", opts: FIX_OPTS, answer: 3 },
      { id: "f5", kind: "radio", q: "\"버스를 자주 타나요?\"", opts: FIX_OPTS, answer: 4 },
      { id: "f6", kind: "radio", q: "\"이름과 전화번호를 적어 주세요\"", opts: FIX_OPTS, answer: 5 }
    ]
  },
  "p3-script": {
    type: "link", title: "내 설문 응답 링크 제출", label: "Google Forms 응답 링크 (https://docs.google.com/forms/...)",
    match: /^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//,
    links: [["Gemini", "https://gemini.google.com"], ["Apps Script", "https://script.google.com"]]
  },
  "p3-prompt": { type: "copy", title: "프롬프트 틀 복사" },
  "p3-answer": { type: "answer", title: "친구 설문에 응답하기", from: "p3-script", count: 2 },

  "p4-nlm": { type: "links", title: "Gemini Canvas", links: [["Gemini 열기", "https://gemini.google.com"]] },
  "p4-nlm-prompt": { type: "copy", title: "인포그래픽 프롬프트 복사" },
  "p4-share": {
    type: "link", title: "인포그래픽 링크 제출", label: "Gemini Canvas 공유 링크 (https://gemini.google.com/share/...)",
    match: /^https:\/\/(gemini\.google\.com|g\.co)\//, gallery: true
  },
  "p4-kahoot": { type: "links", title: "카훗", links: [["kahoot.it 열기", "https://kahoot.it"]] },
  "p4-game": { type: "game", title: "급식왕 탈출" },
  "p4-name": {
    type: "vote", multi: 2, title: "내가 속은 함정 2개", q: "게임에서 속은 함정 2개를 고르세요.",
    opts: ["몰래 장바구니", "해지 방해", "거짓 긴급성", "위장 광고", "숨은 갱신", "기본값 함정", "확인 강요", "잔소리(반복 팝업)", "강제 가입"]
  }
};

// 응답을 받는 활동 (열기/닫기 대상)
export const RESPONDS = (id) => ACT[id] && !["links", "copy", "datacards"].includes(ACT[id].type);

export const DATACARDS = [
  {
    id: "c1", title: "① 제주 일회용컵 반환율", unit: "%", cols: ["시기", "반환율(%)"],
    rows: [["2023.6", 38], ["2023.7", 53], ["2023.8", 64], ["2023.11", 78.4], ["2024.1", 60.7]],
    src: "세계일보 2023.9.18 · 서울신문 2024.3.6"
  },
  {
    id: "c2", title: "② 보증금제 매장 참여율", unit: "%", cols: ["시기", "참여율(%)"],
    rows: [["2023.9", 96.8], ["2024.1", 54.7]], src: "세계일보 2023.9.18 · 서울신문 2024.3.6"
  },
  {
    id: "c3", title: "③ 제주 재활용 하루 배출량", unit: "t/일", cols: ["시기", "배출량(t/일)"],
    rows: [["요일별 배출제 시범 전", 240.6], ["시범 후", 325.6]], src: "jnuri.net · 서울신문 2017.6.30"
  },
  {
    id: "c4", title: "④ 편의점 수와 출생아 수", cols: ["연도", "편의점 수(곳)", "출생아 수(명)"],
    rows: [[2015, 30000, 438000], [2021, 46804, 260000], [2022, 51816, 249000], [2023, 54689, 230000]],
    note: "2015년 편의점 수와 출생아 수는 약수입니다.", src: "아시아경제 2024.10.24 · 뉴시스 2024.2.28 · CEO스코어데일리 2026.4.7"
  },
  {
    id: "c5", title: "⑤ 편의점 수와 1인당 쌀 소비량", cols: ["연도", "편의점 수(곳)", "1인당 쌀 소비량(kg)"],
    rows: [[2022, 51816, 56.7], [2023, 54689, 56.4], [2024, 54852, 55.8]], src: "경향신문 2025.1.23 · 아시아경제 2024.1.26"
  }
];

let _deck = null;
export async function loadDeck() {
  if (_deck) return _deck;
  const meta = await (await fetch("slides/deck.json")).json();
  const css = await (await fetch("slides/deck.css")).text();
  const html = await Promise.all(meta.order.map((id) => fetch(`slides/${id}.html`).then((r) => r.text())));
  const slides = meta.order.map((id, i) => {
    const raw = html[i];
    const notes = (raw.match(/<aside>([\s\S]*?)<\/aside>/) || [])[1] || "";
    const body = raw.replace(/<aside>[\s\S]*?<\/aside>/g, "");
    const tmp = document.createElement("div");
    tmp.innerHTML = body;
    const h = tmp.querySelector("h2") || tmp.querySelector(".bigq, h1") || tmp.querySelector(".eyebrow");
    const pre = tmp.querySelector("pre");
    return { id, i, body, notes: notes.trim(), title: (h ? h.textContent : id === "cover" ? "표지" : id).trim().replace(/\s+/g, " "), pre: pre ? pre.textContent.trim() : "" };
  });
  const sectionStarts = Object.values(meta.sections || {}).map((s) => s.start);
  _deck = { meta, css, slides, sectionStarts };
  return _deck;
}
