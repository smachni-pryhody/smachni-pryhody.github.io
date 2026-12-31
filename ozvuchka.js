/* Озвучення: записані фрази з теки holos/ (пакети по кілька десятків фраз). Чого там немає, читає голос браузера. */
(function () {
  "use strict";
  const KL = window.KL, voiceSay = KL.say, voiceStop = KL.stopSay, A = new Audio(), packs = {}, bits = {}, ix = window.HOLOS_IX || {}; let turn = 0;
  const norm = (t) => String(t).replace(/◯/g, "").replace(/−/g, " мінус ").replace(/_/g, " ").replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u20E3\u200D]/gu, " ").replace(/\s+/g, " ").trim().toLowerCase();
  const find = (t) => {                              // фраза цілком, потім по реченнях, потім по словах через кому
    const k = norm(t); if (ix[k]) return [k];
    const out = []; for (const s of k.split(/(?<=[.!?])\s+/)) { const b = s.replace(/\.+$/, ""), q = [s, b, b + ".", b + "!"].find((x) => ix[x]); if (q) out.push(q); else for (const w of b.split(/,\s*/)) { if (!ix[w]) return null; out.push(w); } }
    return out;
  };
  window.HOLOS = (n, list) => { packs[n].list = list; };
  const pack = (n) => packs[n] || (packs[n] = new Promise((ok, no) => {   // пакет фраз — скрипт, тож працює і з сайту, і з диска
    const s = document.createElement("script"); s.src = (window.HOLOS_URL || "holos/") + n + ".js" + (window.HOLOS_V || ""); s.onload = () => (packs[n].list ? ok(packs[n].list) : no()); s.onerror = () => { delete packs[n]; s.remove(); no(); }; document.head.append(s);
  }));
  const load = async (k) => bits[k] || (bits[k] = "data:audio/mpeg;base64," + (await pack(ix[k][0]))[ix[k][1]]);
  KL.stopSay = function () { turn++; A.pause(); voiceStop(); };
  KL.say = async function (text) {
    if (!text) return; KL.stopSay(); const me = turn;
    const list = find(text); if (!list) return voiceSay(text, true);
    try { list.slice(1).forEach((k) => load(k).catch(() => {})); for (const k of list) { const u = await load(k); if (me !== turn) return; await new Promise((ok, no) => { A.onended = ok; A.onerror = no; A.src = u; A.play().catch(no); }); if (me !== turn) return; } }
    catch (e) { if (me === turn && !(e && e.name === "NotAllowedError")) { voiceSay(text, true); } }
  };
  KL.holos = { find: (t) => find(t) };
  // телефони дозволяють звук лише після дотику: першим дотиком «відмикаємо» програвач
  const un = () => { document.removeEventListener("pointerup", un); if (A.src) return; A.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA="; A.play().catch(() => {}); };
  document.addEventListener("pointerup", un);
})();
