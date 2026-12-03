// 강사 화면·대시보드용 일차 전환 상자. 주소의 ?day= 값을 바꿔 다시 엽니다.
import { SESSION_ID } from "./config.js";
import { el } from "./ui.js";

const DAYS = [["day1", "1일차"], ["day2", "2일차"], ["day3", "3일차"]];
export function daySwitch() {
  const s = el("select", { class: "dayswitch", title: "다른 일차 보기" }, ...DAYS.map(([v, t]) => el("option", { value: v, selected: v === SESSION_ID }, t)));
  s.onchange = () => { const u = new URL(location.href); u.searchParams.set("day", s.value); location.href = u.href; };
  return s;
}
