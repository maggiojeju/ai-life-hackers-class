// 슬라이드 한 장을 1920×1080 iframe으로 그리고 상자 크기에 맞춰 축소합니다.
const BASE = new URL("../", import.meta.url).href;

export function slideDoc(css, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><base href="${BASE}" target="_blank">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700;900&display=swap" rel="stylesheet">
<style>${css}
html,body{margin:0;padding:0;overflow:hidden;background:#FBF8F2}
section{position:relative;width:1920px;height:1080px;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;justify-content:center}
</style></head><body>${body}</body></html>`;
}

export class SlideView {
  constructor(host) {
    this.host = host;
    host.classList.add("slide-host");
    this.frame = document.createElement("iframe");
    this.frame.className = "slide-frame";
    this.frame.setAttribute("title", "슬라이드");
    this.frame.setAttribute("sandbox", "allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    host.appendChild(this.frame);
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(host);
    this.key = null;
  }
  show(css, slide) {
    const key = slide ? slide.id : "";
    if (key === this.key) return;
    this.key = key;
    this.frame.srcdoc = slide ? slideDoc(css, slide.body) : slideDoc(css, "<section></section>");
    this.fit();
  }
  fit() {
    const w = this.host.clientWidth, h = this.host.clientHeight || w * 9 / 16;
    const s = Math.min(w / 1920, h / 1080);
    this.frame.style.transform = `scale(${s})`;
    this.frame.style.left = `${(w - 1920 * s) / 2}px`;
    this.frame.style.top = `${(h - 1080 * s) / 2}px`;
  }
}
