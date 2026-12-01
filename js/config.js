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

// 하루 단위 세션. 2일차 수업에는 'day2'로 바꾸고 slides/를 교체합니다.
export const SESSION_ID = "day1";

// 강사 계정은 저장소에 적지 않습니다.
// Firestore 콘솔에서 admins 컬렉션에 문서 ID = 강사 Google 이메일 로 문서를 하나 만들면 됩니다.
