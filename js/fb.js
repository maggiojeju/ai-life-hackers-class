import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, collection, serverTimestamp, writeBatch, deleteField } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, SESSION_ID, ROSTER_ID } from "./config.js";

// 로컬 테스트: http://localhost:.../?emu 로 열면 Firebase 에뮬레이터에 연결합니다.
const EMU = ["localhost", "127.0.0.1"].includes(location.hostname) && new URLSearchParams(location.search).has("emu");
const cfg = EMU ? { apiKey: "demo-key", authDomain: "localhost", projectId: "demo-alh", appId: "demo" } : firebaseConfig;
export const configured = EMU || !String(firebaseConfig.apiKey).includes("REPLACE_ME");
export const app = configured ? initializeApp(cfg) : null;
export const auth = configured ? getAuth(app) : null;
export const db = configured ? getFirestore(app) : null;
if (EMU) { connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); connectFirestoreEmulator(db, "127.0.0.1", 8080); }
export { SESSION_ID, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, collection, serverTimestamp, writeBatch, deleteField, onAuthStateChanged, signInAnonymously, signOut };

export const sessRef = () => doc(db, "sessions", SESSION_ID);
export const rosterRef = () => doc(db, "roster", ROSTER_ID);
// 활동 문서 경로에 세션 ID를 붙여 일차별로 응답을 나눕니다.
const k = (act) => `${SESSION_ID}__${act}`;
export const respCol = (act) => collection(db, "resp", k(act), "u");
// 다른 일차의 응답(어제 웹앱 다시 보기, 3일 성실상)
export const respColAt = (sid, act) => collection(db, "resp", `${sid}__${act}`, "u");
export const respRef = (act, no) => doc(db, "resp", k(act), "u", String(no));
export const secretCol = (act) => collection(db, "secret", k(act), "u");
export const secretRef = (act, no) => doc(db, "secret", k(act), "u", String(no));
export const assignRef = (act) => doc(db, "assign", k(act));
export const scoreCol = () => collection(db, "scores", SESSION_ID, "u");
export const scoreRef = (no) => doc(db, "scores", SESSION_ID, "u", String(no));

export function anon() {
  return new Promise((res, rej) => {
    const off = onAuthStateChanged(auth, (u) => {
      if (u) { off(); res(u); }
    });
    signInAnonymously(auth).catch(rej);
  });
}

export async function googleLogin() {
  if (EMU) {
    const email = prompt("에뮬레이터 강사 이메일", "teacher@example.com") || "teacher@example.com";
    return (await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })))).user;
  }
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  return (await signInWithPopup(auth, p)).user;
}
