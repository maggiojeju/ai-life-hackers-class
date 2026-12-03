// Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹)에서 복사한 값으로 바꿉니다.
// 이 값은 공개되어도 괜찮은 식별자입니다. 접근 제어는 firestore.rules가 맡습니다.
export const firebaseConfig = {
  apiKey: "AIzaSyBCvZp9p2N2P0Z4Xy0acLHK8IzhP0uly1I",
  authDomain: "ai-life-hackers.firebaseapp.com",
  projectId: "ai-life-hackers",
  storageBucket: "ai-life-hackers.firebasestorage.app",
  messagingSenderId: "630141865104",
  appId: "1:630141865104:web:ad5c8e6ace01e6f525dc15"
};

// 하루 단위 세션. 슬라이드는 slides/<세션ID>/, 활동은 js/deck.js(1일차)·js/day2.js(2일차)·js/day3.js(3일차)에 있습니다.
// 주소 끝에 ?day=day1 을 붙이면 지난 일차를 다시 볼 수 있습니다.
export const DEFAULT_DAY = "day3";
const q = new URLSearchParams(location.search).get("day") || "";
export const SESSION_ID = /^day[1-3]$/.test(q) ? q : DEFAULT_DAY;
// 학생 번호 명단은 1일차에 한 번 등록한 것을 계속 씁니다.
export const ROSTER_ID = "day1";

// 강사 계정은 저장소에 적지 않습니다.
// Firestore 콘솔에서 admins 컬렉션에 문서 ID = 강사 Google 이메일 로 문서를 하나 만들면 됩니다.
