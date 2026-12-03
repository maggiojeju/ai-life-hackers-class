import { configured, auth, db, anon, doc, getDoc, setDoc, onSnapshot, serverTimestamp, sessRef, scoreRef, SESSION_ID } from "./fb.js";
import { loadDeck } from "./deck.js";
import { SlideView } from "./slide-view.js";
import { renderActivity, errMsg } from "./activities.js";
import { el, $, toast } from "./ui.js";

const S = { no: null, sess: null, view: 0, follow: true, deck: null, actKey: "", cleanup: () => {} };

async function main() {
  if (!configured) { $("#gate").hidden = false; $("#gate-msg").textContent = "아직 Firebase 설정 전이에요. 선생님께 알려 주세요."; return; }
  const [deck, user] = await Promise.all([loadDeck(), anon()]);
  S.deck = deck;
  let m = null;
  try { const s = await getDoc(doc(db, "members", user.uid)); if (s.exists()) m = s.data(); } catch {}
  if (m) start(m.no); else askCode(user);
}

function askCode(user) {
  $("#gate").hidden = false;
  const f = $("#code-form"), msg = $("#gate-msg");
  f.hidden = false; $("#sno").focus();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const no = String(parseInt($("#sno").value, 10)), name = $("#sname").value.trim();
    if (!/^\d{1,2}$/.test(no) || no === "0" || !name) { msg.textContent = "번호와 이름을 모두 적어 주세요."; return; }
    msg.textContent = "입장 중…";
    try {
      try { localStorage.setItem("alh-name", name); } catch {}
      await setDoc(doc(db, "members", user.uid), { no, at: serverTimestamp() });
      start(no);
    } catch (err) { console.error(err); msg.textContent = errMsg(err); }
  };
}

function start(no) {
  S.no = no;
  $("#gate").hidden = true;
  $("#app").hidden = false;
  $("#me").textContent = `${no}번`;
  $("#me").title = "번호를 잘못 적었으면 눌러서 바꿔요";
  $("#me").onclick = async () => {
    const v = prompt("내 번호를 다시 적어 주세요", no);
    const n = String(parseInt(v, 10));
    if (!v || !/^[1-9][0-9]?$/.test(n) || n === no) return;
    try { await setDoc(doc(db, "members", auth.currentUser.uid), { no: n, at: serverTimestamp() }); location.reload(); } catch (e) { toast(errMsg(e)); }
  };
  S.sv = new SlideView($("#slide"));
  onSnapshot(sessRef(), (s) => {
    S.sess = s.exists() ? s.data() : { current: 0 };
    const cur = S.sess.current || 0;
    if (S.follow || S.view > cur) S.view = cur;
    render();
  }, (e) => { console.error(e); toast("연결이 끊겼어요. 새로고침해 주세요"); });
  onSnapshot(scoreRef(no), (s) => { const t = s.exists() ? s.data().total || 0 : 0; $("#score").textContent = `⭐ ${t}점`; }, () => {});
  $("#prev").onclick = () => go(S.view - 1);
  $("#next").onclick = () => go(S.view + 1);
  $("#now").onclick = () => go(S.sess.current || 0);
  document.addEventListener("keydown", (e) => {
    if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === "ArrowLeft") go(S.view - 1);
    if (e.key === "ArrowRight") go(S.view + 1);
  });
}

function go(i) {
  const cur = S.sess.current || 0;
  if (i < 0 || i > cur) { if (i > cur) toast("선생님보다 앞서 갈 수 없어요"); return; }
  S.view = i; S.follow = i === cur;
  render();
}

function render() {
  const cur = S.sess.current || 0, slide = S.deck.slides[S.view];
  S.sv.show(S.deck.css, slide);
  $("#prev").disabled = S.view <= 0;
  $("#next").disabled = S.view >= cur;
  $("#now").hidden = S.view === cur;
  $("#pos").textContent = `${S.view + 1} / ${cur + 1}`;
  $("#behind").hidden = S.view === cur;
  const id = slide.id, sess = S.sess;
  const open = !(sess.closed || {})[id], rev = !!(sess.reveal || {})[id], phase = (sess.phase || {})[id] || "";
  const keyVal = String((sess.keys || {})[id] || "");
  const key = `${id}|${open}|${rev}|${phase}|${keyVal}`;
  if (key === S.actKey) return;
  S.actKey = key;
  S.cleanup();
  S.cleanup = renderActivity($("#act"), { id, no: S.no, slide, open: () => open, revealed: () => rev, phase: () => phase, keyVal: () => keyVal });
}

main().catch((e) => { console.error(e); $("#gate").hidden = false; $("#gate-msg").textContent = "불러오지 못했어요. 새로고침해 주세요."; });
