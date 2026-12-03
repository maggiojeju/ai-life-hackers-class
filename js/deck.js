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

import { SESSION_ID } from "./config.js";
import { ACT2 } from "./day2.js";
import { ACT3 } from "./day3.js";

const ACT1 = {

  presurvey: {
    type: "extsurvey", title: "사전 설문",
    url: "https://newsac.kosac.re.kr/public/survey"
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
  "p1-paper": { type: "links", title: "논문 검색", links: [["구글 학술검색", "https://scholar.google.co.kr"], ["RISS", "https://www.riss.kr"], ["KCI", "https://www.kci.go.kr"], ["DBpia", "https://www.dbpia.co.kr"]] },
  "p1-contest": {
    type: "search", title: "검색왕 대회", speed: true,
    links: [["구글 고급 검색", "https://www.google.com/advanced_search"], ["구글 학술검색", "https://scholar.google.co.kr"], ["RISS", "https://www.riss.kr"], ["KCI", "https://www.kci.go.kr"], ["DBpia", "https://www.dbpia.co.kr"]],
    items: [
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
      { id: "v4", kind: "radio", q: "읍면동별 버스 정류장 수", opts: VIZ_OPTS, answer: [0, 4] }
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
    type: "link", title: "내 설문 만들고 응답 링크 제출", copyPre: true, label: "Google Forms 응답 링크 (https://docs.google.com/forms/...)",
    match: /^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//,
    links: [["Gemini", "https://gemini.google.com"], ["Apps Script", "https://script.google.com"]]
  },
  "p3-answer": { type: "answer", title: "친구 설문에 응답하기", from: "p3-script", count: 2 },

  "p4-nlm": { type: "copy", title: "인포그래픽 요청문 복사", links: [["NotebookLM 열기", "https://notebooklm.google.com"]] },
  "p4-share": { type: "image", title: "인포그래픽 이미지 올리기", label: "NotebookLM에서 다운로드한 인포그래픽 이미지", gallery: true },
  "p4-kahoot": { type: "links", title: "카훗", links: [["kahoot.it 열기", "https://kahoot.it"]] },
  "p4-game": { type: "game", title: "급식왕 탈출" },
  "p4-name": {
    type: "vote", multi: 2, title: "내가 속은 함정 2개", q: "게임에서 속은 함정 2개를 고르세요.",
    opts: ["몰래 장바구니", "해지 방해", "거짓 긴급성", "위장 광고", "숨은 갱신", "기본값 함정", "확인 강요", "잔소리(반복 팝업)", "강제 가입"]
  }
};

export const ALL_ACTS = { day1: ACT1, day2: ACT2, day3: ACT3 };
export const ACT = ALL_ACTS[SESSION_ID] || ACT3;

// 응답을 받는 활동 (열기/닫기 대상)
export const NO_RESP = ["links", "copy", "datacards", "showcase", "keyprompt", "awards"];
export const RESPONDS = (id) => ACT[id] && !NO_RESP.includes(ACT[id].type);
// 응답은 없어도 대시보드에 결과 화면을 띄우는 활동
export const SHOWS = (id) => RESPONDS(id) || (ACT[id] && ["showcase", "awards"].includes(ACT[id].type));

export const DATACARDS = [
  {
    id: "c1", sheet: "1-OVm5guVS2QgSHWgxpoFu4eKLXAmjpsPZN8_RFwB_A4", title: "① 제주 일회용컵 반환율", unit: "%", cols: ["시기", "반환율(%)"],
    rows: [["2023.6", 38], ["2023.7", 53], ["2023.8", 64], ["2023.11", 78.4], ["2024.1", 60.7]],
    tips: [
      ["③ 기간 골라 자르기", "2~4행(2023.6~8월)을 선택 → 우클릭 → 행 숨기기. 78.4% → 60.7%만 남아 '추락'처럼 보여요. 반대로 5~6행을 숨기면 '계속 상승'이 돼요."],
      ["① 세로축 자르기", "차트 편집기 → 맞춤설정 → 세로축 → 최솟값에 35. 38%와 78.4%가 몇 배 차이처럼 보여요."],
      ["② 세로축 늘리기·누르기", "세로축 최댓값을 300으로 하거나 차트 테두리를 가로로 길게 끌면 변화가 거의 없어 보여요."],
      ["⑦ 누적 합계", "C1에 누적, C2에 =SUM($B$2:B2)를 넣고 아래로 채운 뒤 C열로 차트를 그리면 2024.1월에 줄어든 게 안 보여요."]
    ],
    src: "세계일보 2023.9.18 · 서울신문 2024.3.6"
  },
  {
    id: "c2", sheet: "1cZ_QE94b6fuVKAOKr7i_7xE1iHxh1_gXh7gC1k6YZ10", title: "② 보증금제 매장 참여율", unit: "%", cols: ["시기", "참여율(%)"],
    rows: [["2023.9", 96.8], ["2024.1", 54.7]], tips: [
      ["① 세로축 자르기", "막대 차트 → 맞춤설정 → 세로축 → 최솟값 50. 2024.1월 막대가 거의 사라져 '붕괴'처럼 보여요."],
      ["② 세로축 늘리기", "최솟값 0, 최댓값 200으로 하면 두 막대 차이가 작아 보여요."],
      ["⑤ 3D 착시", "차트 유형을 원형으로 바꾸거나 맞춤설정 → 차트 스타일 → 3D를 체크해 보세요."],
      ["문구", "같은 54.7%도 '절반 넘게 유지' / '넉 달 만에 절반 가까이 이탈'로 정반대 느낌이 나요."]
    ],
    src: "세계일보 2023.9.18 · 서울신문 2024.3.6"
  },
  {
    id: "c3", sheet: "1Hh7RbLzS9cgA-YWeC6f21D2YDAzlPdqX5eGO-i-qpDw", title: "③ 제주 재활용 하루 배출량", unit: "t/일", cols: ["시기", "배출량(t/일)"],
    rows: [["요일별 배출제 시범 전", 240.6], ["시범 후", 325.6]], tips: [
      ["① 세로축 자르기", "막대 차트 → 맞춤설정 → 세로축 → 최솟값 230. 240.6t → 325.6t이 몇 배 폭증처럼 보여요."],
      ["② 세로축 늘리기", "최댓값을 1000으로 하면 거의 안 늘어난 것처럼 보여요."],
      ["⑤ 3D 착시", "맞춤설정 → 차트 스타일 → 3D를 체크하면 막대 크기 비교가 어려워져요."],
      ["문구", "'85t 늘었다'와 '35% 늘었다'는 같은 뜻이지만 느낌이 달라요. '재활용이 늘었다(좋은 일)'로도, '쓰레기 폭증(나쁜 일)'으로도 쓸 수 있어요."]
    ],
    src: "jnuri.net · 서울신문 2017.6.30"
  },
  {
    id: "c4", sheet: "13ijT_uBJW6O64FSOv6weCs3n2ZjyPf0NStmVR0dmqus", title: "④ 편의점 수와 출생아 수", cols: ["연도", "편의점 수(곳)", "출생아 수(명)"],
    rows: [["2015", 30000, 438000], ["2021", 46804, 260000], ["2022", 51816, 249000], ["2023", 54689, 230000]],
    note: "2015년 편의점 수와 출생아 수는 약수입니다.", tips: [
      ["⑥ 이중 축", "꺾은선 차트 → 맞춤설정 → 계열 → '출생아 수' 선택 → 축: 오른쪽 축. 그다음 세로축과 오른쪽 세로축의 최솟값·최댓값을 따로 바꿔 두 선이 X자로 딱 엇갈리게 만들어요."],
      ["③ 간격 착시", "2015→2021은 6년인데 가로축에서는 1년 간격과 똑같은 거리로 그려져요. 갑자기 꺾인 것처럼 보이는 이유예요."],
      ["③ 기간 골라 자르기", "3~4행(2021·2022)을 숨기면 2015와 2023 두 점만 남아 '8년 만에' 극적으로 보여요."],
      ["① 세로축 자르기", "왼쪽 축 최솟값 28,000, 오른쪽 축 최솟값 220,000처럼 잘라 변화를 키워요."]
    ],
    src: "아시아경제 2024.10.24 · 뉴시스 2024.2.28 · CEO스코어데일리 2026.4.7"
  },
  {
    id: "c5", sheet: "1O4OfmW80LG6SLzU47BsV51JZCa3WbmJcQ5FX4VUoXyA", title: "⑤ 편의점 수와 1인당 쌀 소비량", cols: ["연도", "편의점 수(곳)", "1인당 쌀 소비량(kg)"],
    rows: [["2022", 51816, 56.7], ["2023", 54689, 56.4], ["2024", 54852, 55.8]], tips: [
      ["⑥ 이중 축", "꺾은선 차트 → 맞춤설정 → 계열 → '1인당 쌀 소비량' 선택 → 축: 오른쪽 축 → 오른쪽 세로축 최솟값 55.5, 최댓값 57. 쌀은 폭락, 편의점은 급증하는 X자가 돼요."],
      ["① 세로축 자르기", "쌀 소비량만 막대로 그리고 최솟값 55.5. 0.9kg 줄어든 것이 폭락처럼 보여요."],
      ["문구", "'편의점이 늘자 밥을 안 먹는다?'처럼 함께 움직인 걸 원인처럼 써 보고, 2교시에 배운 '제3의 원인'을 떠올려 보세요."]
    ],
    src: "경향신문 2025.1.23 · 아시아경제 2024.1.26"
  }
];

let _deck = null;
export async function loadDeck() {
  if (_deck) return _deck;
  const dir = `slides/${SESSION_ID}`;
  const meta = await (await fetch(`${dir}/deck.json`)).json();
  const css = await (await fetch(`${dir}/deck.css`)).text();
  const html = await Promise.all(meta.order.map((id) => fetch(`${dir}/${id}.html`).then((r) => r.text())));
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
