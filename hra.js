/* Гра «Смачні пригоди»: мапа, рівні, нагороди, світлиця, казан класу. Зміст рівнів — у rivni.js.
   BOOT (на сторінці): {img, api, mates, csrf, state, shop, ach, open, demo, name, home, book, dyplom, sample}.
   demo: нічого не надсилає на сервер, усі рівні відкриті (показ учителем і пробна версія). */
(function () {
  "use strict";
  const { ST, FACTS, CATCH, DISH, rnd, mix, some } = window.HRA, BOOT = window.BOOT, KL = window.KL || {};
  const root = document.getElementById("hra");
  const ALL = ST.flatMap((s) => [1, 2, 3, 4].map((n) => s.id + "-" + n));
  const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; kids.flat(9).forEach((k) => { if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k)); }); return e; };
  const btn = (cls, on, ...kids) => { const b = h("button", cls, ...kids); b.type = "button"; b.addEventListener("click", on); return b; };
  const lab = (e, t) => { e.setAttribute("aria-label", t); return e; };
  const css = (e, o) => { Object.assign(e.style, o); return e; };
  const svg = (s) => { const d = h("div"); d.innerHTML = s; return d.firstElementChild; };
  const PICT = /^\p{Extended_Pictographic}\uFE0F?/u;
  const isPic = (x) => typeof x === "string" && (PICT.test(x) || /^[a-z]{3,}1?$/.test(x));
  const src = (k) => { const f = (/^[a-z]/.test(k) ? k + (/1$/.test(k) ? ".svg" : ".webp") : "e" + k.codePointAt(0).toString(16) + ".webp"); return (window.PICS && PICS[f]) || BOOT.img + f; };
  const img = (k, cls, alt) => { const i = h("img", cls || ""); i.src = src(k); i.alt = alt || DISH[k] || ""; i.draggable = false; if (!/^[a-z]/.test(k)) i.onerror = () => i.replaceWith(h("span", "emo " + (cls || ""), k)); return i; };
  const rich = (t) => { const m = String(t).match(PICT); return m ? [img(m[0], "ri"), String(t).slice(m[0].length)] : String(t); };   // «🥕 морква» → малюнок і слово
  const thing = (x) => (typeof x === "object" ? [x.shape ? shape(x.shape, x.c) : img(x.i), x.s ? h("span", "", x.s) : null] : isPic(x) ? img(x) : rich(x));
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* приватний режим */ } } };
  const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  let S = BOOT.state || { lv: {}, g: 0, own: [], ach: [], hero: "vasylko", senkan: "", streak: 0, claps: 0, today: { dish: false, catch: [], claps: [] }, stars: 0 };
  let voice = store.get("hra-holos") !== "0", mates = null;
  const HERO = { vasylko: "Вареничок Василько", olenka: "Пампушечка Оленка" };
  const say = (t, force) => { if ((voice || force) && KL.say) { KL.stopSay && KL.stopSay(); KL.say(String(t).replace(/◯/g, "").replace(/−/g, " мінус ").replace(/_/g, " "), true); } };
  const hush = () => KL.stopSay && KL.stopSay();
  const beep = (ok) => voice && KL.beep && KL.beep(ok);
  const party = () => { if (!calm && KL.confetti) KL.confetti(); };
  const stars = (id) => S.lv[id] || 0, done = (s) => [1, 2, 3, 4].every((n) => stars(s + "-" + n));
  const open = (id) => { const i = ALL.indexOf(id); return BOOT.demo && !BOOT.sample || BOOT.open || i === 0 || stars(id) > 0 || stars(ALL[i - 1]) > 0; };
  const next = () => ALL.find((x) => !stars(x)) || null;
  const lvl = (id) => { const [s, n] = id.split("-").map(Number); return { st: ST[s - 1], n, L: ST[s - 1].levels[n - 1] }; };
  const speaker = (t) => lab(btn("spk", (e) => { e.stopPropagation(); say(typeof t === "function" ? t() : t, true); }, img("🔊")), "Послухати");
  const toast = (...k) => { const t = h("div", "toast", ...k); t.setAttribute("role", "status"); document.body.append(t); setTimeout(() => t.classList.add("bye"), 3200); setTimeout(() => t.remove(), 3700); };

  /* ---------- збереження ---------- */
  function local(b) {                              // ті самі правила, що й у hra.py, але лише в пам'яті сторінки
    const out = { g: 0, stars: 0, up: 0, ach: [] }, d = S;
    if (b.act === "level") {
      const old = d.lv[b.id] || 0, was = ST.filter((s) => done(s.id)).map((s) => s.id);
      out.stars = b.err <= 1 ? 3 : b.err <= 3 ? 2 : 1; out.up = Math.max(0, out.stars - old); out.g = (old ? 0 : 5) + 5 * out.up || 2;
      d.lv[b.id] = Math.max(old, out.stars); d.stars += out.up; d.streak = d.streak || 1;
      out.dish = (ST.find((s) => done(s.id) && !was.includes(s.id)) || { id: 0 }).id;
      if (!b.err) d.gold = 1; if (!b.hints && !old) d.self = (d.self || 0) + 1;
    } else if (b.act === "catch") { if (!d.today.catch.includes(b.id)) { d.today.catch.push(b.id); out.g = Math.floor(b.score / 2); } d.catches = (d.catches || 0) + 1; }
    else if (b.act === "day") { if (!d.today.dish) { d.today.dish = true; out.g = 10; d.days = (d.days || 0) + 1; } }
    else if (b.act === "buy") { const it = BOOT.shop.find((x) => x[0] === b.id); if (d.g < it[2]) return { ok: false }; d.g -= it[2]; d.own.push(b.id); }
    else if (b.act === "hero") d.hero = b.id; else if (b.act === "senkan") d.senkan = b.lines.join("\n"); else if (b.act === "seen") d.claps = 0;
    else if (b.act === "clap") { d.today.claps.push(b.id); d.sent = (d.sent || 0) + 1; }
    d.g += out.g;
    const n = Object.keys(d.lv).length, all = (a, z) => ST.slice(a, z).every((s) => done(s.id));
    const R = { start: n >= 1, gold: d.gold, ten: n >= 10, half: n >= 24, all: n >= 48, mova: all(0, 6), lik: all(6, 11), self: d.self >= 5, catch: d.catches >= 5, home: d.own.length >= 6, poet: d.senkan, pot: d.stars >= 144, three: d.streak >= 3, week: d.streak >= 7, day: d.days >= 5 };
    Object.keys(R).forEach((k) => { if (R[k] && !d.ach.includes(k)) { d.ach.push(k); out.ach.push(k); } });
    return { ok: true, state: d, new: out };
  }
  async function send(body) {
    if (BOOT.demo) return local(body);
    for (;;) {
      try {
        const r = await fetch(BOOT.api, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-CSRF-Token": BOOT.csrf }, body: JSON.stringify(body) });
        if (r.redirected || r.status === 401 || r.status === 400) { location.reload(); return new Promise(() => {}); }
        const j = await r.json(); if (j.ok) S = j.state; return j;
      } catch (e) { await new Promise((go) => { const w = pop(img(S.hero, "pop-hero"), h("h2", "", "Немає зв’язку"), h("p", "", "Перевір інтернет, і ми збережемо результат."), btn("go", () => { w.remove(); go(); }, "Спробувати ще раз")); }); }
    }
  }
  const news = (n) => { (n.ach || []).forEach((k, i) => setTimeout(() => toast(img(BOOT.ach[k][0]), h("div", "", h("b", "", "Нова відзнака: " + BOOT.ach[k][1]), h("small", "", BOOT.ach[k][2]))), i * 900)); hud(); };

  /* ---------- каркас ---------- */
  function pop(...kids) { const box = h("div", "pop-in", ...kids), w = h("div", "pop", box); w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.addEventListener("click", (e) => { if (e.target === w && w.dataset.free) w.remove(); }); w.addEventListener("keydown", (e) => { if (e.key === "Escape" && w.dataset.free) w.remove(); }); document.body.append(w); setTimeout(() => { const b = box.querySelector("button"); b && b.focus({ preventScroll: true }); }, 60); return w; }
  const top = h("header", "hud"), main = h("main", "scr"), nav = h("nav", "tabs");
  nav.setAttribute("aria-label", "Розділи гри");
  root.append(top, main, nav);
  const TABS = [["mapa", "🗺️", "Мапа"], ["nahorody", "🏆", "Нагороди"], ["svitlytsia", "🏠", "Світлиця"], ["klas", "🍲", "Мій казан"]];
  function hud() {
    const home = h("a", "h-back", img("🏠")); home.href = BOOT.home; lab(home, BOOT.homeName || "До кабінету"); if (!BOOT.home) home.style.visibility = "hidden";
    const mute = btn("h-mute", () => { voice = !voice; store.set("hra-holos", voice ? "1" : "0"); if (!voice) hush(); hud(); }, img(voice ? "🔊" : "🔇")); lab(mute, voice ? "Вимкнути голос" : "Увімкнути голос");
    const count = (pic, n, name) => { const c = h("span", "h-n", img(pic), h("b", "", n)); c.title = name; lab(c, name + ": " + n); return c; };
    top.replaceChildren(home, h("span", "h-name", "Смачні пригоди"), count("⭐", S.stars, "Зірки"), count("🌾", S.g, "Колоски"), count("🍽️", ST.filter((s) => done(s.id)).length + "/12", "Страви"), mute);
  }
  function tabs(on) { nav.replaceChildren(...TABS.map(([k, i, n]) => { const a = h("a", on === k ? "on" : "", img(i), h("span", "", n)); a.href = "#" + k; if (on === k) a.setAttribute("aria-current", "page"); return a; })); }
  const go = (x) => { if (location.hash === "#" + x) route(); else location.hash = x; };
  let leave = null;
  function route() {
    hush(); if (leave) { leave(); leave = null; }
    document.querySelectorAll(".pop").forEach((x) => x.remove());
    const x = location.hash.slice(1), m = x.match(/^riven-(\d+-\d)$/), c = x.match(/^koshyk-(\d+)$/), scr = { mapa: map, nahorody: prizes, svitlytsia: room, klas: klass, strava: dayDish, start }[x];
    root.className = ""; window.scrollTo(0, 0);
    if (m && ALL.includes(m[1]) && open(m[1])) return level(m[1]);
    if (c && ST[c[1] - 1] && (stars(c[1] + "-2") || BOOT.demo)) return basket(+c[1]);
    if (!scr) return go(Object.keys(S.lv).length || x ? "mapa" : "start");
    hud(); root.classList.toggle("notabs", x === "start"); tabs(x); main.className = "scr s-" + x; main.replaceChildren(); scr();
  }

  /* ---------- початок: обкладинка книги ---------- */
  function start() {
    const colors = ["#E3262E", "#F0A500", "#2E8B2E", "#E8692A", "#1F5FBF", "#8E2BA8", "#E3262E"];
    const t2 = h("span", "t2", [..."ПРИГОДИ"].map((c, i) => css(h("i", "", c), { color: colors[i] })));
    const pick = (k) => { const b = btn("hero-b" + (S.hero === k ? " on" : ""), async () => { S.hero = k; main.querySelectorAll(".hero-b").forEach((x) => x.classList.toggle("on", x === b)); say("Привіт! Я " + HERO[k] + ". Рушаймо в мандрівку!"); send({ act: "hero", id: k }); }, img(k), h("span", "", HERO[k])); return b; };
    main.append(h("section", "cover", lab(h("h1", "", h("span", "t1", "СМАЧНІ"), t2), "Смачні пригоди"), h("p", "cv-sub", "Гра-мандрівка за книгою завдань"), css(h("div", "cv-pic"), { backgroundImage: "url(" + src("oblozhka") + ")" }),
      h("div", "cv-card", h("h2", "", "Хто піде з тобою в мандрівку?"), h("div", "heroes", pick("vasylko"), pick("olenka")), btn("go big", () => go("mapa"), "Рушаймо!"), btn("lnk dor", () => adults(), "Для дорослих"))));
  }

  /* ---------- для дорослих ---------- */
  function adults() {
    const w = pop(h("h2", "", "Для дорослих"),
      h("p", "", "Гра повторює книгу завдань «Смачні пригоди» для 1 класу: 6 станцій з української мови, 5 з математики та підсумкова. На кожній станції по 4 рівні."),
      h("p", "", "Успіхи зберігаються лише в цьому браузері. Реєстрації та реклами немає, жодні дані про дитину нікуди не надсилаються."),
      btn("sec", () => { BOOT.open = !BOOT.open; BOOT.save(); w.remove(); toast(BOOT.open ? "Усі рівні відкрито." : "Рівні відкриваються по черзі."); }, BOOT.open ? "Відкривати рівні по черзі" : "Відкрити всі рівні"),
      btn("sec", () => { const q = pop(h("h2", "", "Стерти всі зірки й нагороди?"), h("p", "", "Повернути їх не можна."), btn("go", () => q.remove(), "Ні, залишити"), btn("sec", () => BOOT.reset(), "Так, почати спочатку")); }, "Почати гру спочатку"),
      h("p", "dr", "Паланський ліцей Паланської сільської ради, 2026"), btn("x", () => w.remove(), "×"));
    w.dataset.free = 1;
  }

  /* ---------- мапа ---------- */
  const tree = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s})"><rect x="-9" y="-40" width="18" height="60" rx="6" fill="#8A5A2B"/><circle cy="-90" r="58" fill="${c}"/><circle cx="-34" cy="-62" r="38" fill="${c}"/><circle cx="36" cy="-60" r="40" fill="${c}"/><g fill="#E23B2E"><circle cx="-22" cy="-92" r="7"/><circle cx="20" cy="-112" r="7"/><circle cx="26" cy="-64" r="7"/><circle cx="-34" cy="-56" r="7"/></g></g>`;
  const hut = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><rect width="230" height="120" fill="#FFFDF6"/><rect y="98" width="230" height="22" fill="#2C6FB3"/><path d="M-34,10 Q40,-120 115,-126 Q190,-120 264,10Z" fill="#E2B04A"/><path d="M-34,10 Q115,-16 264,10" fill="none" stroke="#B98527" stroke-width="7"/><rect x="92" y="34" width="46" height="86" fill="#8A5A2B"/><g fill="#8FD0F0" stroke="#2C6FB3" stroke-width="6"><rect x="24" y="36" width="44" height="40"/><rect x="162" y="36" width="44" height="40"/></g></g>`;
  const sun = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0 V70" stroke="#3B8C3F" stroke-width="8"/><path d="M0,44 Q30,20 34,46 Q20,56 0,54Z" fill="#3B8C3F"/>${Array.from({ length: 12 }, (_, i) => `<ellipse cy="-26" rx="9" ry="17" fill="#FFC52E" transform="rotate(${i * 30})"/>`).join("")}<circle r="17" fill="#6B3E16"/></g>`;
  const cloud = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})" fill="#fff" opacity=".95"><circle r="42"/><circle cx="52" cy="-22" r="52"/><circle cx="112" cy="-4" r="44"/><rect x="-10" width="130" height="42" rx="20"/></g>`;
  function map() {
    const nx = next(), cur = nx ? lvl(nx).st.id : 12, bar = h("div", "m-top");
    if (nx) { const { st, L } = lvl(nx); bar.append(btn("m-go", () => go("riven-" + nx), img(st.dish), h("span", "", h("small", "", (Object.keys(S.lv).length ? "Далі" : "Почни тут") + " · Станція " + st.id + ", " + st.name), h("b", "", L.t)), h("i", "m-play", "▶"))); }
    else bar.append(h("div", "m-go", img("🏆"), h("span", "", h("b", "", "Усі 12 страв готові!"), h("small", "", "Повертайся на станції, щоб зібрати всі зірки."))));
    const day = btn("m-day" + (S.today.dish ? " ok" : ""), () => (Object.keys(S.lv).length ? go("strava") : toast("Спочатку пройди перший рівень.")), img("🍽️"), h("span", "", h("b", "", "Страва дня"), h("small", "", S.today.dish ? "Готово! Нова буде завтра" : "5 завдань · 10 колосків")));
    bar.append(day);
    const wrap = h("div", "map"); main.append(bar, wrap);
    const draw = () => {
      const W = wrap.clientWidth, k = W < 560 ? 2 : W < 900 ? 3 : 4, R = W < 560 ? 48 : 62, dy = R * 2 + (W < 560 ? 104 : 112), y0 = 150 + R, rows = Math.ceil(12 / k), H = y0 + dy * (rows - 1) + R + 130, m = W * .5 / k, pt = [];
      for (let i = 0; i < 12; i++) { const r = Math.floor(i / k), c = r % 2 ? k - 1 - i % k : i % k; pt.push([m + c * W / k, y0 + r * dy + (i % 2 ? 16 : -10)]); }
      let d = `M${pt[0][0]},${pt[0][1]}`; for (let i = 1; i < 12; i++) { const [a, b] = pt[i - 1], [x, y] = pt[i]; if (i % k) d += ` C${(a + x) / 2},${b} ${(a + x) / 2},${y} ${x},${y}`; else { const o = (Math.floor(i / k) % 2 ? 1 : -1) * Math.min(m * .9, 130); d += ` C${a + o},${b + 20} ${x + o},${y - 20} ${x},${y}`; } }
      const G = ["#B9E08A", "#A2D472", "#8CC861", "#79BD54", "#6BB24C", "#5EA645"], q = [];
      for (let r = 0; r <= rows; r++) { const y = 118 + r * dy, a = r % 2 ? 26 : -26; q.push(`<path d="M0,${y} Q${W * .25},${y + a} ${W * .5},${y} T${W},${y - a * .4} V${H} H0Z" fill="${G[Math.min(r, 5)]}"/>`); }
      const deco = [hut(W * .72, 62, W < 560 ? .42 : .62), tree(W * .06, 142, .55, "#2F8F4E"), tree(W * .95, 136, .5, "#3FA35B")];
      for (let r = 1; r < rows; r++) { const y = y0 + r * dy - dy / 2; for (let c = 0; c < k - 1; c++) { const x = (c + 1) * W / k; deco.push((r + c) % 3 === 0 ? sun(x - 20, y - 6, .62) + sun(x + 14, y + 6, .5) : (r + c) % 3 === 1 ? tree(x, y + 34, .5, "#2F8F4E") : k > 2 ? hut(x - 34, y - 6, .3) : tree(x, y + 34, .42, "#3FA35B")); } }
      const bg = svg(`<svg class="m-bg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5CC3E8"/><stop offset="1" stop-color="#E4F7F2"/></linearGradient></defs><rect width="${W}" height="240" fill="url(#sky)"/>${cloud(W * .22, 52, .5)}${cloud(W * .5, 40, .4)}${q.join("")}${deco.join("")}<path d="${d}" fill="none" stroke="#D9A65A" stroke-width="40" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#FBE3AE" stroke-width="30" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#D8342B" stroke-width="5" stroke-dasharray="4 18" stroke-linecap="round"/></svg>`);
      wrap.style.height = H + "px"; wrap.replaceChildren(bg);
      ST.forEach((s, i) => {
        const can = open(s.id + "-1"), full = done(s.id), sum = [1, 2, 3, 4].reduce((a, n) => a + stars(s.id + "-" + n), 0), b = btn("stop" + (can ? "" : " lock") + (full ? " full" : "") + (s.id === cur ? " cur" : ""), () => station(s), h("span", "disc", img(s.dish)), h("i", "num", s.id), h("span", "nm", s.name), h("span", "pip", can ? [img("⭐"), sum + "/12"] : img("🔒")));
        lab(b, "Станція " + s.id + ". " + s.name + (can ? ". Зірок " + sum + " із 12" : ". Ще закрита")); css(b, { left: pt[i][0] + "px", top: pt[i][1] + "px", "--r": R + "px" }); b.style.setProperty("--r", R + "px"); b.style.setProperty("--c", s.color); wrap.append(b);
        const here = mates && mates.names ? mates.kids.filter((x) => !x.me && x.go && x.st === s.id) : [];
        if (here.length) wrap.append(css(h("span", "here", here.slice(0, 4).map((x) => h("i", "", x.av)), here.length > 4 ? "+" + (here.length - 4) : null), { left: pt[i][0] + "px", top: pt[i][1] - R - 10 + "px" }));
      });
      const p = pt[cur - 1]; wrap.append(css(img(S.hero, "walker"), { left: p[0] + R * .72 + "px", top: p[1] - R * 1.05 + "px" }));
    };
    draw(); let w = innerWidth; const re = () => { if (innerWidth !== w) { w = innerWidth; draw(); } }; addEventListener("resize", re); leave = () => removeEventListener("resize", re);
    if (cur > 4) { const c = wrap.querySelector(".cur"); c && c.scrollIntoView({ block: "center" }); }
    if (!mates) loadMates().then(() => { if (location.hash === "#mapa") draw(); });
    if (S.claps > 0) { toast(img("👏"), h("div", "", h("b", "", "Тобі плескають!"), h("small", "", "Однокласники раді твоїм успіхам: " + S.claps + " 👏"))); send({ act: "seen" }); }
  }
  function station(s) {
    if (!open(s.id + "-1")) { beep(false); return toast(img("🔒"), h("div", "", h("b", "", s.name), h("small", "", "Спочатку пройди попередню станцію."))); }
    const list = h("div", "lv-list", s.levels.map((L, i) => { const id = s.id + "-" + (i + 1), ok = open(id), b = btn("lv" + (ok ? "" : " lock"), () => ok && go("riven-" + id), h("i", "", ok ? i + 1 : img("🔒")), h("b", "", L.t), h("span", "st3", [1, 2, 3].map((n) => { const e = img("⭐"); if (stars(id) < n) e.className = "off"; return e; }))); b.disabled = !ok; return b; }));
    const bonus = stars(s.id + "-2") || BOOT.demo && !BOOT.sample, w = pop(h("div", "st-head", img(s.dish), h("div", "", h("small", "", "Станція " + s.id + " · " + s.part), h("h2", "", s.name))), list,
      bonus ? btn("bonus", () => go("koshyk-" + s.id), img("🧺"), h("span", "", h("b", "", "Гра «Кошик»"), h("small", "", CATCH[s.id][0]))) : h("p", "muted", "Пройди 2 рівні — і відкриється гра «Кошик»."),
      BOOT.book ? (() => { const a = h("a", "lnk", "Відкрити цей розділ у книзі"); a.href = BOOT.book.replace("999", s.page); return a; })() : null, btn("x", () => w.remove(), "×"));
    w.dataset.free = 1; w.firstChild.style.setProperty("--c", s.color); lab(w.querySelector(".x"), "Закрити");
  }

  /* ---------- малюнки до завдань ---------- */
  const shape = (s, c) => svg(`<svg class="shp" viewBox="0 0 100 100" role="img" aria-label="фігура"><g fill="${c}" stroke="rgba(0,0,0,.25)" stroke-width="3">${{ circle: '<circle cx="50" cy="50" r="40"/>', square: '<rect x="14" y="14" width="72" height="72" rx="4"/>', rect: '<rect x="4" y="26" width="92" height="48" rx="4"/>', triangle: '<path d="M50 10 92 86H8Z"/>', oval: '<ellipse cx="50" cy="50" rx="46" ry="29"/>' }[s]}</g></svg>`);
  const clock = (hr) => svg(`<svg class="clk" viewBox="0 0 200 200"><circle cx="100" cy="100" r="94" fill="#fff" stroke="#C62828" stroke-width="9"/>${Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return `<g data-h="${i + 1}"><circle cx="${100 + 72 * Math.sin(a)}" cy="${100 - 72 * Math.cos(a)}" r="17" fill="transparent"/><text x="${100 + 72 * Math.sin(a)}" y="${100 - 72 * Math.cos(a) + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="#2b2320">${i + 1}</text></g>`; }).join("")}<line x1="100" y1="100" x2="100" y2="50" stroke="#1F5FBF" stroke-width="6" stroke-linecap="round"/>${hr ? `<line class="hh" x1="100" y1="100" x2="100" y2="64" stroke="#C62828" stroke-width="10" stroke-linecap="round" transform="rotate(${hr * 30} 100 100)"/>` : ""}<circle cx="100" cy="100" r="8" fill="#2b2320"/></svg>`);
  function stage(t) {
    const b = h("div", "stage");
    if (t.read) b.append(h("div", "read", h("h3", "", t.read[0], speaker(t.read[1])), h("p", "", t.read[1])));
    if (t.pic && t.t !== "coins") b.append(img(t.pic, "pic"));
    if (t.word) b.append(h("div", "word" + (t.text1 ? " long" : ""), t.word));
    if (t.rebus) b.append(h("div", "rebus", t.rebus.map((x) => (isPic(x) ? img(x) : h("b", /^\d+$/.test(x) ? "dg" : "", x)))));
    if (t.show) b.append(h("div", "show", t.show.map(([k, n, off]) => (k === "/" ? h("i", "br") : k === "+" || k === "◯" ? h("b", "sg", k) : h("span", "bunch" + (n > 5 ? " many" : ""), Array.from({ length: n }, (_, i) => h("span", off && i >= n - off ? "eaten" : "", img(k))))))));
    if (t.line) b.append(h("div", "line", t.line.map((k) => img(k))));
    if (t.shapes) { const C = ["#D8342B", "#F0A500", "#2E8B57", "#1F7AC2", "#8E3BB0", "#E8692A"]; b.append(h("div", "line", t.shapes.map((s, i) => shape(s, C[i % 6])))); }
    if (t.clock) b.append(clock(t.clock));
    if (t.pyr) b.append(h("div", "pyr", t.pyr.map((r) => h("div", "", r.map((x) => h("b", "", x))))));
    if (t.ruler) { const [n, c] = t.ruler; b.append(svg(`<svg class="rul" viewBox="0 0 330 92" role="img" aria-label="Лінійка"><rect x="15" y="10" width="${n * 30}" height="20" rx="9" fill="${c}"/><rect x="5" y="40" width="320" height="46" rx="6" fill="#FFE9A8" stroke="#C99A2E" stroke-width="2"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${15 + i * 30} 40v16" stroke="#4a3a10" stroke-width="2"/><text x="${15 + i * 30}" y="76" text-anchor="middle" font-size="16" font-weight="700" fill="#4a3a10">${i}</text>`).join("")}</svg>`)); }
    if (t.recipe) b.append(h("div", "recipe", h("h3", "", "Млинці"), t.recipe.map(([i, s]) => h("div", "", img(i), s))));
    if (t.chart) b.append(h("div", "chart", t.chart.map(([i, s, n]) => h("div", "", h("span", "", Array.from({ length: n }, () => h("i"))), img(i), h("small", "", s)))));
    return b.childNodes.length ? b : null;
  }

  /* ---------- рушії завдань: (поле, завдання, ctx) → функція підказки ---------- */
  const E = {};
  E.pick = (box, t, c) => {
    const bs = t.o.map((o, i) => btn("opt", () => { if (i === 0) { bs[0].classList.add("ok"); bs.forEach((x) => { x.disabled = true; }); c.ok(); } else { bs[i].classList.add("no"); bs[i].disabled = true; c.bad(); } }, thing(o), t.unit || ""));
    bs.forEach((b, i) => { const o = t.o[i]; if (o.i && !o.s) lab(b, "Малюнок"); if (o.shape) lab(b, { circle: "круг", square: "квадрат", rect: "прямокутник", triangle: "трикутник", oval: "овал" }[o.shape]); });
    box.append(h("div", "opts" + (t.big ? " bigs" : "") + (typeof t.o[0] === "object" ? " pics" : "") + (t.o.some((o) => String(o).length > 16) ? " wide" : ""), mix(bs)));
    return () => { const w = bs.slice(1).filter((b) => !b.disabled); if (w.length > 1) { const x = some(w, 1)[0]; x.disabled = true; x.classList.add("gone"); } };
  };
  E.build = (box, t, c) => {
    let pos = 0; const P = t.parts, sl = P.map((_, i) => h("span", "slot", t.col ? h("i", "", i + 1) : null)); sl[0].classList.add("now");
    if (t.key) box.append(h("div", "key", t.key.map(([a, b]) => h("span", "", img(a), "= " + b)))); if (t.code) box.append(h("div", "line", t.code.map((k) => img(k)))); if (t.acro) box.append(h("div", "acro", t.acro.map((w) => h("div", "", h("b", "", w[0]), w.slice(1)))));
    let order = mix([...P.keys()]); for (let k = 0; k < 9 && order.every((x, i) => P[x] === P[i]); k++) order = mix(order);
    const all = mix([...order.map((i) => P[i]), ...(t.extra || [])]);
    const tiles = (all.slice(0, P.length).join("|") === P.join("|") ? all.reverse() : all).map((s) => { const b = btn("tile", () => put(b, s), t.pics ? [img(t.pics[s]), h("span", "", s)] : s); b.dataset.s = s; return b; });
    const put = (b, s) => { if (s !== P[pos]) { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return c.bad(); } sl[pos].append(t.pics ? img(t.pics[s]) : s); sl[pos].classList.add("in"); sl[pos].classList.remove("now"); b.disabled = true; b.classList.add("used"); beepSoft(); pos++; if (pos === P.length) { box.classList.add("joined"); tiles.forEach((x) => { x.disabled = true; }); c.ok(P.join(t.gap || t.col || t.pics ? " " : "")); } else sl[pos].classList.add("now"); };
    box.append(h("div", "slots" + (t.col ? " col" : t.gap ? " gap" : P.length > 6 ? " tight" : ""), sl), h("div", "tiles" + (t.col ? " col" : ""), tiles));
    return () => { const b = tiles.find((x) => !x.disabled && x.dataset.s === P[pos]); b && put(b, P[pos]); };
  };
  const beepSoft = () => { if (!voice) return; try { const A = beepSoft.a = beepSoft.a || new (window.AudioContext || window.webkitAudioContext)(), o = A.createOscillator(), g = A.createGain(); o.frequency.value = 620; g.gain.setValueAtTime(.06, A.currentTime); g.gain.exponentialRampToValueAtTime(.001, A.currentTime + .1); o.connect(g).connect(A.destination); o.start(); o.stop(A.currentTime + .11); } catch (e) { /* без звуку */ } };
  E.sort = (box, t, c) => {
    c.tol(2); let i = 0; const card = h("div", "sort-card"), bins = t.bins.map((n, k) => btn("bin", () => put(k), h("b", "", rich(n)), h("span", "in")));
    const show = () => { card.replaceChildren(h("span", "", rich(t.items[i][0])), speaker(t.items[i][0]), h("small", "", i + 1 + " із " + t.items.length)); };
    const put = (k) => { if (i >= t.items.length) return; if (t.items[i][1] !== k) { bins[k].classList.remove("shake"); void bins[k].offsetWidth; bins[k].classList.add("shake"); return c.bad(); } bins[k].querySelector(".in").append(h("em", "", rich(t.items[i][0]))); beepSoft(); i++; if (i === t.items.length) { card.remove(); bins.forEach((b) => { b.disabled = true; }); c.ok(); } else show(); };
    show(); box.append(card, h("div", "bins", bins)); return () => put(t.items[i][1]);
  };
  E.pairs = (box, t, c) => {
    c.tol(2); let a = null, left = t.p.length, k = 0; const ls = [], rs = [];
    const tap = (side, i) => { const b = side[i]; if (a && a.side === side) { a.side[a.i].classList.remove("sel"); if (a.i === i) { a = null; return; } a = null; } if (!a) { a = { side, i }; b.classList.add("sel"); return; } const x = a.side[a.i]; a = null; x.classList.remove("sel"); if (same(side === ls ? i : ls.indexOf(x), side === rs ? i : rs.indexOf(x))) join(ls.includes(b) ? b : x, rs.includes(b) ? b : x); else { [x, b].forEach((z) => { z.classList.remove("shake"); void z.offsetWidth; z.classList.add("shake"); }); c.bad(); } };
    const same = (i, j) => i === j || JSON.stringify(t.p[i][1]) === JSON.stringify(t.p[j][1]);
    const join = (x, y) => { [x, y].forEach((z) => { z.disabled = true; z.classList.add("m" + k); z.append(h("i", "lnkn", k + 1)); }); k++; beepSoft(); if (!--left) c.ok(); };
    t.p.forEach(([x, y], i) => { ls.push(btn("pr", () => tap(ls, i), thing(x))); rs.push(btn("pr", () => tap(rs, i), thing(y))); });
    box.append(h("div", "pairs", h("div", "", mix(ls)), h("div", "", mix(rs)))); return () => { const i = ls.findIndex((x) => !x.disabled); if (i >= 0) { const j = rs.findIndex((y, n) => !y.disabled && same(i, n)); a && a.side[a.i].classList.remove("sel"); a = null; join(ls[i], rs[j]); } };
  };
  E.memory = (box, t, c) => {
    let up = [], left = t.p.length, busy = false; const cards = mix(t.p.flatMap(([x, y], i) => [[x, i], [y, i]])).map(([x, i]) => { const b = btn("mem", () => { if (busy || up.includes(b) || b.disabled) return; b.classList.add("up"); up.push(b); if (up.length < 2) return; const [p, q] = up; if (p.dataset.i === q.dataset.i) { p.disabled = q.disabled = true; [p, q].forEach((z) => z.classList.add("ok")); up = []; beepSoft(); if (!--left) c.ok(); } else { busy = true; setTimeout(() => { [p, q].forEach((z) => z.classList.remove("up")); up = []; busy = false; }, 1100); } }, h("span", "f", thing(x)), h("span", "bk")); b.dataset.i = i; return lab(b, "Картка"); });
    box.append(h("div", "mems", cards)); return () => { cards.forEach((x) => x.classList.add("up")); busy = true; setTimeout(() => { cards.forEach((x) => { if (!x.disabled && !up.includes(x)) x.classList.remove("up"); }); busy = false; }, 1600); };
  };
  E.serve = (box, t, c) => {
    let n = t.have; const pl = h("div", "plate"), cnt = h("b", "cnt"), draw = () => { pl.replaceChildren(...Array.from({ length: n }, (_, i) => h("span", i >= t.have ? "new" : "", img(t.item)))); cnt.textContent = n; };
    const chk = btn("go", () => { if (n === t.n) { ctl.querySelectorAll("button").forEach((b) => { b.disabled = true; }); c.ok(); } else c.bad(n < t.n ? "Замало. Додай ще." : "Забагато. Забери трохи."); }, "Готово");
    const ctl = h("div", "ctl", lab(btn("rnd", () => { if (n > t.have) { n--; draw(); } }, "−"), "Забрати"), cnt, lab(btn("rnd plus", () => { if (n < 14) { n++; draw(); beepSoft(); } }, "+"), "Додати"), chk);
    draw(); box.append(pl, ctl); return () => { if (n < t.n) n++; else if (n > t.n) n--; draw(); };
  };
  E.cross = (box, t, c) => {
    c.tol(4); let r = 0, p = 0; const L = Math.max(...t.rows.map((x) => x[3])), W = L + Math.max(...t.rows.map((x) => x[0].length - x[3])), g = h("div", "cross"), clue = h("div", "clue"), keys = h("div", "tiles"); g.style.setProperty("--n", W);
    const cells = t.rows.map(([w, , , k], i) => { const o = [...w].map((_, j) => { const e = h("span", "cell" + (j === k ? " key" : "")); css(e, { gridRow: i + 1, gridColumn: L - k + j + 1 }); g.append(e); return e; }); return o; });
    const put = (b, ch) => { const w = t.rows[r][0]; if (w[p] !== ch) { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return c.bad(); } cells[r][p].textContent = ch.toUpperCase(); b.disabled = true; b.classList.add("used"); beepSoft(); p++; if (p === w.length) { r++; p = 0; if (r === t.rows.length) { g.classList.add("fin"); keys.remove(); clue.replaceChildren("Таємне слово: ", h("b", "", t.rows.map((x) => x[0][x[3]]).join("").toUpperCase())); c.ok(); } else set(); } else mark(); };
    const mark = () => cells.forEach((o, i) => o.forEach((e, j) => { e.classList.toggle("now", i === r && j === p); e.classList.toggle("row", i === r); }));
    const set = () => { const [w, pic, txt] = t.rows[r]; clue.replaceChildren(h("i", "", r + 1), isPic(pic) ? img(pic) : h("b", "ex", pic), h("span", "", txt), speaker(txt)); let o = mix([...w]); if (o.join("") === w) o.reverse(); keys.replaceChildren(...o.map((ch) => { const b = btn("tile", () => put(b, ch), ch.toUpperCase()); b.dataset.s = ch; return b; })); mark(); };
    set(); box.append(clue, g, keys); return () => { const b = [...keys.children].find((x) => !x.disabled && x.dataset.s === t.rows[r][0][p]); b && put(b, b.dataset.s); };
  };
  E.find = (box, t, c) => {
    c.tol(3); const N = 7, A = "аоиіеунтрслвкмдпбгзя"; let G, at;
    for (let tr = 0; tr < 200; tr++) { G = Array.from({ length: N }, () => Array(N).fill("")); at = {}; if (t.words.every((w) => { for (let k = 0; k < 60; k++) { const v = Math.random() < .5, r = rnd(0, v ? N - w.length : N - 1), q = rnd(0, v ? N - 1 : N - w.length), cs = [...w].map((_, i) => [r + (v ? i : 0), q + (v ? 0 : i)]); if (cs.every(([a, b], i) => !G[a][b] || G[a][b] === w[i])) { cs.forEach(([a, b], i) => { G[a][b] = w[i]; }); at[w] = cs; return true; } } return false; })) break; }
    let st = null, left = t.words.length; const chips = t.words.map((w) => h("span", "chip", w)), cell = G.map((row, r) => row.map((ch, q) => { const b = btn("fc", () => hit(r, q), (ch || A[rnd(0, A.length - 1)]).toUpperCase()); b.dataset.p = r + "," + q; return b; }));
    const hit = (r, q) => { if (!st) { st = [r, q]; cell[r][q].classList.add("sel"); return; } const [a, b] = st; st = null; cell[a][b].classList.remove("sel"); if (a === r && b === q) return; const w = t.words.find((x) => at[x] && !at[x].ok && [at[x][0], at[x][at[x].length - 1]].every(([m, n]) => m === a && n === b || m === r && n === q)); if (!w) { const v = byChance(a, b, r, q); if (!v) return c.bad(); return open1(v); } open1(w); };
    const byChance = (a, b, r, q) => {               // те саме слово могло скластися ще й з випадкових букв: теж зараховуємо
      if (a !== r && b !== q) return null; const n = Math.max(Math.abs(a - r), Math.abs(b - q)), cs = Array.from({ length: n + 1 }, (_, i) => [a + Math.sign(r - a) * i, b + Math.sign(q - b) * i]); if (r < a || q < b) cs.reverse();
      const v = t.words.find((x) => at[x] && !at[x].ok && x.toUpperCase() === cs.map(([m, k]) => cell[m][k].textContent).join("")); if (v) at[v] = cs; return v; };
    const open1 = (w) => { at[w].ok = true; at[w].forEach(([a, b]) => cell[a][b].classList.add("ok")); chips[t.words.indexOf(w)].classList.add("ok"); beepSoft(); if (!--left) { cell.flat().forEach((b) => { b.disabled = true; }); c.ok(); } };
    const g = h("div", "find", cell); let dn = null; g.addEventListener("pointerdown", (e) => { dn = e.target.closest(".fc"); if (dn && dn.releasePointerCapture && e.pointerId != null) try { dn.releasePointerCapture(e.pointerId); } catch (x) { /* */ } }); g.addEventListener("pointerup", (e) => { const u = document.elementFromPoint(e.clientX, e.clientY), v = u && u.closest(".fc"); if (dn && v && v !== dn) { if (st) { cell[st[0]][st[1]].classList.remove("sel"); st = null; } hit(...dn.dataset.p.split(",").map(Number)); hit(...v.dataset.p.split(",").map(Number)); } dn = null; });
    box.append(h("div", "chips", chips), g); return () => { const w = t.words.find((x) => !at[x].ok); if (w) { const [a, b] = at[w][0]; cell[a][b].classList.add("tip"); setTimeout(() => cell[a][b].classList.remove("tip"), 2500); } };
  };
  E.maze = (box, t, c) => {
    const N = 7, D = [[0, 1], [1, 0], [0, -1], [-1, 0]], id = (r, q) => r * N + q; let link, path;
    do { link = Array.from({ length: N * N }, () => new Set()); const seen = new Set([0]), stk = [0]; while (stk.length) { const x = stk[stk.length - 1], r = Math.floor(x / N), q = x % N, o = D.map(([a, b]) => [r + a, q + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(id(a, b))); if (!o.length) { stk.pop(); continue; } const [a, b] = o[rnd(0, o.length - 1)], y = id(a, b); link[x].add(y); link[y].add(x); seen.add(y); stk.push(y); }
      const from = { 0: null }, Q = [0]; while (Q.length) { const x = Q.shift(); link[x].forEach((y) => { if (!(y in from)) { from[y] = x; Q.push(y); } }); } path = []; for (let x = N * N - 1; x != null; x = from[x]) path.unshift(x); } while (path.length < 15 || path.length > 27);
    let me = 0; const cells = Array.from({ length: N * N }, (_, x) => { const b = btn("mz", () => step(x)); ["r", "d"].forEach((s, i) => { if (!link[x].has(x + (i ? N : 1))) b.classList.add("w" + s); }); return lab(b, "Клітинка " + (Math.floor(x / N) + 1) + ", " + (x % N + 1)); });
    [...t.word].forEach((ch, i) => { cells[path[Math.round((i + 1) * (path.length - 2) / t.word.length)]].append(h("b", "", ch.toUpperCase())); }); cells[N * N - 1].append(img("🥣"));
    some([...cells.keys()].filter((x) => x && !path.includes(x)), 5).forEach((x) => cells[x].append(h("b", "", "ОКИЛП"[rnd(0, 4)])));
    const hero = img("varenyk1", "mz-me"), place = () => { cells[me].append(hero); cells[me].classList.add("was"); }; place();
    const step = (x) => { if (hero.dataset.end) return; const r = Math.floor(me / N), q = me % N, dx = Math.sign(x % N - q), dy = Math.sign(Math.floor(x / N) - r); if (dx && dy || x === me) return; let y = me; while (y !== x) { const z = y + dx + dy * N; if (!link[y].has(z)) break; y = z; cells[y].classList.add("was"); } if (y === me) { beep(false); return; } me = y; place(); beepSoft(); if (me === N * N - 1) { hero.dataset.end = 1; c.ok(); } };
    const mv = (d) => step(me + d), pad = h("div", "pad", [["↑", -N, "Вгору"], ["←", -1, "Ліворуч"], ["↓", N, "Вниз"], ["→", 1, "Праворуч"]].map(([s, d, n]) => lab(btn("rnd", () => { const z = me + d; if (link[me].has(z)) mv(d); else beep(false); }, s), n)));
    const kd = (e) => { const d = { ArrowUp: -N, ArrowLeft: -1, ArrowDown: N, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); if (link[me].has(me + d)) mv(d); } }; document.addEventListener("keydown", kd); c.off(() => document.removeEventListener("keydown", kd));
    box.append(h("div", "mzw", h("div", "maze", cells), pad)); return () => { const i = path.indexOf(me); let to; if (i >= 0) to = path[Math.min(i + 1, path.length - 1)]; else { const Q = [[me]], sn = new Set([me]); while (Q.length) { const p = Q.shift(), x = p[p.length - 1]; if (path.includes(x)) { to = p[1]; break; } link[x].forEach((y) => { if (!sn.has(y)) { sn.add(y); Q.push([...p, y]); } }); } } cells[to].classList.add("tip"); setTimeout(() => cells[to].classList.remove("tip"), 2000); };
  };
  E.sudoku = (box, t, c) => {
    c.tol(2); let op; const many = (g, n) => {           // скільки розв'язків: порожні клітинки добираємо так, щоб відповідь була одна
      const x = g.indexOf(-1); if (x < 0) return n + 1; const R = Math.floor(x / 4), C = x % 4; for (let v = 0; v < 4 && n < 2; v++) if ([0, 1, 2, 3].every((i) => g[R * 4 + i] !== v && g[i * 4 + C] !== v)) { g[x] = v; n = many(g, n); g[x] = -1; } return n; };
    do op = new Set(some([...Array(16).keys()], t.open)); while (many([...t.grid.join("")].map((v, x) => (op.has(x) ? -1 : +v)), 0) > 1); let cur = null, left = t.open; const val = (x) => +t.grid[Math.floor(x / 4)][x % 4];
    const cells = Array.from({ length: 16 }, (_, x) => { const b = btn("sd" + (op.has(x) ? " op" : ""), () => sel(x), op.has(x) ? null : thing(t.items[val(x)])); b.disabled = !op.has(x); return lab(b, "Рядок " + (Math.floor(x / 4) + 1) + ", стовпчик " + (x % 4 + 1)); });
    const sel = (x) => { cur = x; cells.forEach((b, i) => b.classList.toggle("sel", i === x)); }, put = (k) => { if (cur == null) return; if (val(cur) !== k) return c.bad(); const b = cells[cur]; b.append(...[thing(t.items[k])].flat()); b.disabled = true; b.classList.remove("sel", "op"); b.classList.add("ok"); op.delete(cur); beepSoft(); if (!--left) { cur = null; pal.remove(); c.ok(); } else sel([...op].sort((a, z) => a - z)[0]); };
    const pal = h("div", "tiles", t.items.map((x, k) => btn("tile", () => put(k), thing(x)))); sel([...op].sort((a, z) => a - z)[0]); box.append(h("div", "sud", cells), pal); return () => put(val(cur));
  };
  E.grid = (box, t, c) => {
    c.tol(2); let i = 0, w = ""; const out = h("div", "word"), adr = h("div", "chips", t.path.map((a) => h("span", "chip", a))), key = (r, q) => t.rows[r] + t.cols[q], cells = {};
    const g = h("div", "adr"); g.style.setProperty("--n", t.cols.length + 1); g.append(h("i"), ...t.cols.map((x) => h("i", "", x)));
    t.rows.forEach((R, r) => { g.append(h("i", "", R)); t.cols.forEach((_, q) => { const k = key(r, q), pic = t.pics && t.pics[k], b = cells[k] = btn("ad", () => hit(k), t.cells ? t.cells[r * t.cols.length + q] : "?"); if (pic) b.dataset.pic = pic; g.append(lab(b, k)); }); });
    const hit = (k) => { if (i >= t.path.length) return; if (k !== t.path[i]) return c.bad(); const b = cells[k]; b.classList.add("ok"); if (b.dataset.pic) b.replaceChildren(img(b.dataset.pic)); else { w += b.textContent; out.textContent = w; } adr.children[i].classList.add("ok"); beepSoft(); i++; if (i === t.path.length) { Object.values(cells).forEach((x) => { x.disabled = true; if (x.dataset.pic) x.replaceChildren(img(x.dataset.pic)); }); c.ok(w); } };
    box.append(adr, t.cells ? out : "", g); return () => { const b = cells[t.path[i]]; b.classList.add("tip"); setTimeout(() => b.classList.remove("tip"), 2000); };
  };
  E.rushnyk = (box, t, c) => {
    c.tol(3); let col = 0, left = t.map.length * t.map[0].length; const EX = (s) => { const a = rnd(0, 3); return Math.random() < .3 ? 10 + "−" + (10 - s) : s - a + "+" + a; }, cells = [];
    const pal = t.colors.map(([n, hex, name], i) => { const b = btn("hue" + (i ? "" : " on"), () => { col = i; pal.forEach((x, k) => x.classList.toggle("on", k === i)); }, h("b", "", n), name); b.style.setProperty("--c", hex); return b; });
    const put = (b, v) => { if (v !== col) return c.bad("Порахуй ще раз: " + b.textContent + "."); b.style.background = t.colors[v][1]; b.classList.add("in"); b.disabled = true; beepSoft(); if (!--left) { g.classList.add("fin"); pals.remove(); c.ok(); } };
    const g = h("div", "rush", t.map.map((r) => [...r].map((v) => { const b = btn("rc", () => put(b, +v), EX(t.colors[v][0])); b.dataset.v = v; cells.push(b); return b; }))), pals = h("div", "cols", pal); g.style.setProperty("--n", t.map[0].length);
    box.append(g, pals); return () => { const b = cells.find((x) => !x.disabled && +x.dataset.v === col) || cells.find((x) => !x.disabled); col = +b.dataset.v; pal.forEach((x, k) => x.classList.toggle("on", k === col)); put(b, col); };
  };
  E.clock = (box, t, c) => {
    const w = h("div", "stage"), set = (n) => { w.replaceChildren(clock(n)); if (n !== t.h12) wire(); }, wire = () => w.querySelectorAll("[data-h]").forEach((g) => { g.setAttribute("tabindex", 0); g.setAttribute("role", "button"); g.style.cursor = "pointer"; const f = () => { const n = +g.dataset.h; set(n); if (n === t.h12) c.ok(); else c.bad(); }; g.addEventListener("click", f); g.addEventListener("keydown", (e) => { if (e.key === "Enter") f(); }); });
    w.append(clock(0)); wire(); box.append(w); return () => { const x = w.querySelector(`[data-h="${t.h12}"] circle`); x && x.setAttribute("fill", "#FFE58A"); };
  };
  E.coins = (box, t, c) => {
    c.tol(2); let got = []; const sum = () => got.reduce((a, b) => a + b, 0), tray = h("div", "tray"), n = h("b", "cnt"), beam = t.scales ? svg('<svg class="bm" viewBox="0 0 300 120"><path d="M150 20v84M110 108h80" stroke="#8A5A2B" stroke-width="10" stroke-linecap="round"/><g class="arm"><path d="M40 28H260" stroke="#8A5A2B" stroke-width="9" stroke-linecap="round"/><path d="M40 28 18 70h44ZM260 28l-22 42h44Z" fill="none" stroke="#B98527" stroke-width="3"/><path d="M10 70h60q-8 18-30 18t-30-18ZM230 70h60q-8 18-30 18t-30-18Z" fill="#F0A500"/></g><circle cx="150" cy="24" r="9" fill="#D8342B"/></svg>') : null;
    const draw = () => { tray.replaceChildren(...got.map((x, i) => lab(btn(t.scales ? "wt" : "coin c" + x, () => { got.splice(i, 1); draw(); }, x), "Забрати " + x))); n.textContent = sum() + " " + t.unit; if (beam) beam.querySelector(".arm").style.transform = "rotate(" + Math.max(-10, Math.min(10, (sum() - t.sum) * 2.5)) + "deg)"; };
    const add = (x) => { if (sum() === t.sum) return; got.push(x); draw(); beepSoft(); if (sum() === t.sum) { box.querySelectorAll("button").forEach((b) => { b.disabled = true; }); c.ok(); } else if (sum() > t.sum) c.bad("Забагато. Торкнися " + (t.scales ? "гирі" : "монети") + " на таці, щоб забрати."); };
    draw(); box.append(h("div", "buy", isPic(t.pic) ? img(t.pic) : null, h("b", "price", t.sum + " " + t.unit)), beam || "", h("div", "ctl", n), tray, h("div", "purse", t.coins.map((x) => lab(btn(t.scales ? "wt" : "coin c" + x, () => add(x), x), "Покласти " + x))));
    return () => { while (sum() > t.sum) got.pop(); draw(); const x = [...t.coins].reverse().find((v) => v <= t.sum - sum()); x && add(x); };
  };
  E.quest = (box, t, c) => {
    c.tol(2); let i = 0; const lk = h("div", "lockw", t.steps.map(() => h("span", "", img("🔒")))), ex = h("div", "word"), pad = h("div", "tiles nums", Array.from({ length: 10 }, (_, n) => btn("tile", () => hit(n + 1), n + 1)));
    const show = () => { ex.textContent = t.steps[i][0] + " = ?"; lk.children[i].classList.add("now"); }, hit = (n) => { if (n !== t.steps[i][1]) return c.bad(); lk.children[i].replaceChildren(t.steps[i][2].toUpperCase()); lk.children[i].className = "ok"; beepSoft(); i++; if (i === t.steps.length) { ex.remove(); pad.remove(); c.ok(t.steps.map((x) => x[2]).join("")); } else show(); };
    show(); box.append(lk, ex, pad); return () => hit(t.steps[i][1]);
  };
  E.own = (box, t, c) => {
    const L = []; let step = 0, T, many = []; const card = h("div", "sen"), ask = h("div", "own-q"), opts = h("div", "opts");
    const show = () => card.replaceChildren(...L.map((x) => h("div", "", x))), cap = (s) => s[0].toUpperCase() + s.slice(1);
    const Q = [["Про що твій вірш?", () => Object.entries(t.topics).map(([k, v]) => [v[0], () => { T = v; L.push(v[0]); nextQ(); }, k])], ["Який? Обери 2 слова.", () => words(T[1], 2)], ["Що робить? Обери 3 слова.", () => words(T[2], 3)], ["Обери речення.", () => T[3].map((s) => [s, () => { L.push(s); nextQ(); }])], ["Одне слово про головне.", () => T[4].map((s) => [s, () => { L.push(s); nextQ(); }])]];
    const words = (a, n) => { many = []; return a.map((s) => [s, (b) => { b.disabled = true; many.push(s); if (many.length === n) { L.push(cap(many.join(", ")) + "."); nextQ(); } }]); };
    const draw = () => { const [q, f] = Q[step]; ask.replaceChildren(h("b", "", step + 1 + ". " + q), speaker(q)); opts.className = "opts" + (step ? "" : " pics"); opts.replaceChildren(...f().map(([s, on, pic]) => { const b = btn("opt", () => { beepSoft(); on(b); }, pic ? [img(pic), h("span", "", s)] : s); return b; })); };
    const nextQ = () => { step++; show(); if (step < 5) draw(); else { ask.remove(); opts.remove(); card.classList.add("fin"); say(L.join(". "), true); send({ act: "senkan", lines: L }).then((r) => news(r.new)); c.ok("Чудовий вірш!", true); } };
    show(); draw(); box.append(card, ask, opts); return () => {};
  };

  /* ---------- рівень: аркуш книги ---------- */
  const PRAISE = ["Молодець!", "Дуже смачно!", "Чудово!", "Так тримати!", "Як справжній кухар!", "Гарно вийшло!", "Супер!"];
  function play(tasks, o) {                         // o: {num, title, dish, color, end(err, hints), back}
    root.className = "inlevel"; let i = 0, err = 0, spoons = 3, used = 0, off = []; const again = [];
    const dots = h("div", "dots"), body = h("div", "task"), foot = h("div", "foot"), sheet = h("section", "sheet", h("div", "strip"), h("header", "sh-head", h("i", "", o.num), h("h1", "", o.title), img(o.dish)), dots, body, foot);
    sheet.style.setProperty("--c", o.color);
    const quit = lab(btn("quit", () => { const w = pop(img(S.hero, "pop-hero"), h("h2", "", "Повернутися на мапу?"), h("p", "", "Цей рівень доведеться почати спочатку."), btn("go", () => w.remove(), "Граю далі"), btn("sec", () => go(o.back || "mapa"), "На мапу")); }, "×"), "Вийти з рівня");
    main.className = "scr s-level"; main.replaceChildren(h("div", "lv-top", quit, dots, lab(btn("h-mute", (e) => { voice = !voice; store.set("hra-holos", voice ? "1" : "0"); if (!voice) hush(); e.currentTarget.replaceChildren(img(voice ? "🔊" : "🔇")); }, img(voice ? "🔊" : "🔇")), "Голос")), sheet);
    leave = () => off.forEach((f) => f());
    const paint = () => dots.replaceChildren(...tasks.map((_, k) => h("i", k < i ? "ok" : k === i ? "now" : "")));
    const show = () => {
      off.forEach((f) => f()); off = []; paint(); const t = tasks[i]; let miss = 0, tol = 1, fin = false, counted = false;
      const bub = h("div", "bub"), hero = img(S.hero, "hero"), talk = (s, cls) => { bub.textContent = s; bub.className = "bub on " + (cls || ""); };
      const nextB = btn("go nextb", () => { i++; if (i === tasks.length && again.length) { tasks = [...tasks, ...again.splice(0).map((x) => ({ ...x, again: true }))]; toast(img(S.hero), "Ще разок повторимо те, що було складним."); } if (i < tasks.length) show(); else o.end(err, used); }, i + 1 < tasks.length || again.length ? "Далі" : "Готово"); nextB.hidden = true;
      const ctx = { tol: (n) => { tol = n; }, off: (f) => off.push(f),
        ok: (m, keep) => { if (fin) return; fin = true; hintB.disabled = true; beep(true); const pr = some(PRAISE, 1)[0], tm = setTimeout(() => keep || say(pr), 450); off.push(() => clearTimeout(tm)); body.classList.add("solved"); hero.classList.add("jump"); talk((m && !keep ? cap1(m) + ". " : m ? m + " " : "") + (keep ? "" : pr), "good"); nextB.hidden = false; nextB.focus({ preventScroll: true }); if (nextB.getBoundingClientRect().bottom > innerHeight) nextB.scrollIntoView({ block: "end", behavior: calm ? "auto" : "smooth" }); },
        bad: (m) => { if (fin) return; miss++; beep(false); if (miss >= tol && !counted) { counted = true; if (!t.again) err++; if (again.length < 2 && ["pick", "build", "serve", "clock", "coins"].includes(t.t) && !t.again) again.push(t); } const s = m || t.h || "Спробуй ще раз."; talk(s, "oops"); if (miss === 1 || m) say(s); } };
      const cap1 = (s) => s[0].toUpperCase() + s.slice(1), ask = () => t.say || t.q;
      const field = h("div", "field"), st = stage(t); body.className = "task"; body.replaceChildren(h("div", "q" + (t.eq ? " eq" : t.riddle ? " rid" : t.long ? " lng" : ""), speaker(ask), h("h2", "", t.q)), ...(st ? [st] : []), field);
      const hint = E[t.t](field, t, ctx);
      const hintB = lab(btn("hint", () => { if (!spoons || fin) return; spoons--; used++; if (t.h) { talk(t.h, "tip"); say(t.h); } hint(); hb(); }), "Підказка"), hb = () => { hintB.replaceChildren(img("💡"), h("span", "", "Підказка"), h("span", "sp", [0, 1, 2].map((k) => { const e = img("🥄"); if (k >= spoons) e.className = "off"; return e; }))); if (!spoons) hintB.disabled = true; }; hb();
      foot.replaceChildren(hero, bub, hintB, nextB); say(ask());
    };
    show();
  }
  function level(id) {
    const { st, n, L } = lvl(id), pool = L.make(), k = L.n || 6, tasks = pool.length > k ? some([...pool.keys()], k).sort((a, b) => a - b).map((x) => pool[x]) : pool;
    play(tasks, { num: st.id + "." + n, title: L.t, dish: st.dish, color: st.color, end: async (err, hints) => { const r = await send({ act: "level", id, err, hints }); if (r.ok) result(id, r.new); else go("mapa"); } });
  }
  function dayDish() {
    const ids = Object.keys(S.lv), ok = new Set(["pick", "pairs", "sort", "build", "serve", "clock", "coins", "grid"]), t = [];
    if (!ids.length) return go("mapa");
    for (let g = 0; t.length < 5 && g < 400; g++) { const x = some(some(ids, 1).map((k) => lvl(k).L)[0].make(), 1)[0]; if (ok.has(x.t) && !t.some((y) => y.q === x.q && y.word === x.word && y.t === x.t)) t.push(x); }
    if (!t.length) return go("mapa");
    play(t, { num: "★", title: "Страва дня", dish: ST[new Date().getDate() % 12].dish, color: "#C62828", end: async () => { const r = await send({ act: "day" }); hush(); party(); beep(true);
      main.replaceChildren(h("section", "res", img(S.hero, "res-hero"), h("h1", "", "Страву дня приготовано!"), r.new.g ? h("p", "gain", "+" + r.new.g, img("🌾")) : h("p", "", "Сьогодні ти вже отримав нагороду. Завтра буде нова страва."), btn("go big", () => go("mapa"), "На мапу"))); root.className = ""; tabs("mapa"); news(r.new); } });
  }
  function result(id, n) {
    const { st, n: k } = lvl(id), nx = ALL[ALL.indexOf(id) + 1]; root.className = ""; tabs("mapa"); main.className = "scr"; hush(); window.scrollTo(0, 0);
    if (n.stars === 3 || n.dish) party(); beep(true);
    const st3 = h("div", "big3", [1, 2, 3].map((x) => css(img("⭐", n.stars < x ? "off" : ""), { animationDelay: x * .25 + "s" })));
    main.replaceChildren(h("section", "res", img(S.hero, "res-hero"), h("h1", "", n.stars === 3 ? "Усі три зірки!" : n.stars === 2 ? "Дуже добре!" : "Рівень пройдено!"), st3, h("p", "gain", "+" + n.g, img("🌾"), n.up ? h("span", "", "+" + n.up, img("⭐"), " у твій казан") : null), n.stars < 3 ? h("p", "muted", "Пройди ще раз, щоб зібрати 3 зірки.") : null,
      n.dish ? h("div", "newdish", h("small", "", "Нова страва у твоїй колекції"), img(ST[n.dish - 1].dish), h("h2", "", cap(DISH[ST[n.dish - 1].dish] || { kulish: "куліш", banosh: "банош" }[ST[n.dish - 1].dish])), h("p", "", FACTS[ST[n.dish - 1].dish])) : null,
      h("div", "res-b", nx ? btn("go big", () => go("riven-" + nx), k === 4 ? "Наступна станція" : "Наступний рівень") : btn("go big", () => go("nahorody"), "До нагород"), btn("sec", () => go("riven-" + id), "Ще раз"), btn("sec", () => go("mapa"), "Мапа"))));
    say((n.dish ? "Ти зібрав нову страву! " + FACTS[ST[n.dish - 1].dish] : some(PRAISE, 1)[0])); mates = null; news(n);
  }
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  /* ---------- міні-гра «Кошик» ---------- */
  function basket(s) {
    const [q, good, bad] = CATCH[s], st = ST[s - 1]; root.className = "inlevel"; let x = .5, items = [], got = 0, oops = 0, last = 0, spawn = 0, left = 50, raf = 0, run = false, dir = 0;
    const f = h("div", "bk-field"), bas = h("div", "bk-bas", img("🧺"), img(S.hero, "bk-hero")), sc = h("b", "", "0 / 10"), tm = h("b", "", "50"); f.append(bas); f.style.setProperty("--c", st.color);
    const intro = h("div", "bk-in", h("h1", "", q), h("p", "", "Води пальцем або мишкою. Стрілки ← → теж працюють."), h("div", "chips", good.slice(0, 3).map((g) => h("span", "chip ok", isPic(g) ? img(g) : g))), btn("go big", () => { intro.remove(); run = true; last = performance.now(); raf = requestAnimationFrame(tick); }, "Лови!"));
    f.append(intro); main.className = "scr s-level"; main.replaceChildren(h("div", "lv-top", lab(btn("quit", () => go("mapa"), "×"), "Вийти"), h("span", "bk-sc", img("🧺"), sc), h("span", "bk-sc", img("⭐"), "час ", tm)), f); say(q);
    const move = (e) => { const r = f.getBoundingClientRect(); x = Math.max(.08, Math.min(.92, (e.clientX - r.left) / r.width)); }; f.addEventListener("pointermove", move); f.addEventListener("pointerdown", move);
    const kd = (e) => { if (e.key === "ArrowLeft") dir = -1; else if (e.key === "ArrowRight") dir = 1; else return; e.preventDefault(); }, ku = () => { dir = 0; }; document.addEventListener("keydown", kd); document.addEventListener("keyup", ku);
    leave = () => { run = false; cancelAnimationFrame(raf); document.removeEventListener("keydown", kd); document.removeEventListener("keyup", ku); };
    const tick = (now) => {
      if (!run) return; const dt = Math.min(.05, (now - last) / 1000), H = f.clientHeight; last = now; left -= dt; spawn -= dt; x = Math.max(.08, Math.min(.92, x + dir * dt * .9)); tm.textContent = Math.max(0, Math.ceil(left));
      if (spawn <= 0) { spawn = 1.15; const ok = Math.random() < .58, k = some(ok ? good : bad, 1)[0], e = h("span", "fall", isPic(k) ? img(k) : k), c = rnd(17, 83) / 100; e.style.left = c * 100 + "%"; f.append(e); items.push({ e, c, y: -50, ok, v: H / rnd(38, 50) * 10 }); }
      bas.style.left = x * 100 + "%";
      items = items.filter((i) => { i.y += i.v * dt; i.e.style.transform = "translate(-50%," + i.y + "px)"; if (i.y > H - 104 && i.y < H - 40 && Math.abs(i.c - x) * f.clientWidth < 62) { i.e.remove(); if (i.ok) { got++; beepSoft(); } else { oops++; beep(false); bas.classList.remove("shake"); void bas.offsetWidth; bas.classList.add("shake"); } sc.textContent = got + " / 10"; return false; } if (i.y > H) { i.e.remove(); return false; } return true; });
      if (got >= 10 || left <= 0) { run = false; end(); } else raf = requestAnimationFrame(tick);
    };
    const end = async () => { const r = await send({ act: "catch", id: s, score: Math.max(0, got - oops) }); if (got >= 8) party(); root.className = ""; tabs("mapa"); main.className = "scr";
      main.replaceChildren(h("section", "res", img(S.hero, "res-hero"), h("h1", "", "У кошику: " + got), oops ? h("p", "", "Зайвого впіймано: " + oops) : h("p", "", "І жодної зайвої речі!"), r.ok && r.new.g ? h("p", "gain", "+" + r.new.g, img("🌾")) : null, h("div", "res-b", btn("go big", () => go("mapa"), "На мапу"), btn("sec", () => route(), "Ще раз")))); if (r.ok) news(r.new); };
  }

  /* ---------- нагороди ---------- */
  function prizes() {
    const n = ST.filter((s) => done(s.id)).length;
    main.append(...[h("h1", "", "Моя кулінарна книга"), h("p", "lead", "Пройди всі 4 рівні станції — і страва твоя. Зібрано " + n + " із 12."),
      h("div", "album", ST.map((s) => { const ok = done(s.id), full = [1, 2, 3, 4].every((k) => stars(s.id + "-" + k) === 3), nm = DISH[s.dish] || { kulish: "куліш", banosh: "банош" }[s.dish], c = h("article", "dish" + (ok ? "" : " lock") + (full ? " gold" : ""), h("div", "d-pic", img(s.dish)), h("h2", "", ok ? cap(nm) : "Станція " + s.id), h("p", "", ok ? FACTS[s.dish] : s.name), ok ? speaker(cap(nm) + ". " + FACTS[s.dish]) : null); c.style.setProperty("--c", s.color); return c; })),
      n && BOOT.dyplom ? (() => { const a = h("a", "go", "Мій диплом для друку"); a.href = BOOT.dyplom; a.target = "_blank"; return h("p", "", a); })() : null,
      S.senkan ? h("div", "sen fin", h("small", "", "Мій сенкан"), S.senkan.split("\n").map((x) => h("div", "", x))) : null,
      h("h1", "", "Відзнаки"), h("div", "achs", (BOOT.achk || Object.keys(BOOT.ach)).map((k) => [k, BOOT.ach[k]]).map(([k, [e, t, d]]) => h("div", "ach" + (S.ach.includes(k) ? " on" : ""), img(e), h("b", "", t), h("small", "", d))))].filter(Boolean));
    if (S.streak > 1) main.append(h("p", "lead", "Ти граєш " + S.streak + " " + window.HRA.pl(S.streak, ["день", "дні", "днів"]) + " поспіль!"));
  }

  /* ---------- світлиця ---------- */
  function room() {
    const has = (k) => S.own.includes(k), scene = h("div", "room", svg(`<svg viewBox="0 0 1000 620" aria-hidden="true"><rect width="1000" height="620" fill="#FFF6E2"/><rect width="1000" height="46" fill="#A9743A"/><g fill="#8A5A2B"><rect x="90" width="40" height="66"/><rect x="480" width="40" height="66"/><rect x="870" width="40" height="66"/></g><rect y="440" width="1000" height="180" fill="#D9A867"/><g stroke="#B98549" stroke-width="4"><path d="M0 490H1000M0 550H1000M150 440v50M420 440v50M700 440v50M280 490v60M600 490v60M880 490v60"/></g><rect y="428" width="1000" height="16" fill="#2C6FB3"/><g><rect x="600" y="110" width="190" height="180" rx="6" fill="#8FD0F0" stroke="#2C6FB3" stroke-width="14"/><path d="M607 245q50-36 96-6t80-10v54H607Z" fill="#8CC861"/><circle cx="746" cy="156" r="20" fill="#FFD23F"/><path d="M695 110v180M600 198h190" stroke="#2C6FB3" stroke-width="10"/><rect x="584" y="290" width="222" height="16" rx="6" fill="#8A5A2B"/></g><g><path d="M0 200h180v240H0Z" fill="#fff" stroke="#E3D3B0" stroke-width="5"/><path d="M0 200h200v22H0Z" fill="#EADFC4"/><path d="M36 440v-70q50-52 100 0v70Z" fill="#4A2A12"/><path d="M56 440q-6-34 20-50 0 20 12 24 12-20 6-34 34 26 24 60Z" fill="#FF9A1F"/><g fill="#D8342B"><circle cx="40" cy="270" r="10"/><circle cx="140" cy="270" r="10"/></g><path d="M50 270q40-34 80 0" stroke="#2E8B57" stroke-width="6" fill="none"/><path d="M40 66h100v134H40Z" fill="#fff" stroke="#E3D3B0" stroke-width="5"/></g><g><rect x="210" y="392" width="700" height="24" rx="8" fill="#A9743A"/><rect x="250" y="416" width="26" height="120" fill="#8A5A2B"/><rect x="842" y="416" width="26" height="120" fill="#8A5A2B"/></g></svg>`));
    if (has("rushnyk")) scene.append(h("div", "rushnyk"));
    BOOT.shop.forEach(([k, , , pic, x, y, w]) => { if (w && has(k)) scene.append(css(img(pic, "it"), { left: x + "%", top: y + "%", width: w + "%" })); }); scene.append(img(S.hero, "r-hero"));
    main.append(h("h1", "", "Моя світлиця"), scene, h("p", "lead", "У тебе ", h("b", "", S.g), img("🌾", "ri"), " Їх дають за рівні, страву дня і гру «Кошик»."),
      h("div", "shop", BOOT.shop.map(([k, name, price, pic]) => { const own = has(k), b = btn("buyb" + (own ? " own" : S.g < price ? " poor" : ""), async () => { if (own) return; if (S.g < price) { beep(false); return toast("Ще бракує колосків: " + (price - S.g)); } const r = await send({ act: "buy", id: k }); if (r.ok) { beep(true); route(); news(r.new); } }, pic ? img(pic) : h("span", "mini-r"), h("b", "", name), own ? h("small", "", "✓ у світлиці") : h("small", "", price, img("🌾"))); return b; })));
  }

  /* ---------- клас ---------- */
  async function loadMates() {
    if (BOOT.demo) { mates = BOOT.sample ? sample() : { demo: true, pot: null, kids: [], names: true }; return; }
    try { mates = await (await fetch(BOOT.mates, { credentials: "same-origin" })).json(); } catch (e) { mates = null; }
  }
  function sample() { const m = JSON.parse(JSON.stringify(BOOT.sample)); m.pot.stars = S.stars; return m; }
  async function klass() {
    main.append(h("h1", "", "Мій казан")); await loadMates(); if (location.hash !== "#klas") return;
    if (!mates) return main.append(h("p", "lead", "Не вдалося завантажити. Перевір інтернет і відкрий вкладку ще раз."));
    if (mates.demo) { const a = h("a", "go", "Прогрес класу"); a.href = BOOT.teacher; return main.append(h("p", "lead", "Тут учні бачать спільний казан і однокласників на мапі. Успіхи свого класу дивіться на сторінці для вчителя."), h("p", "", a)); }
    const P = mates.pot, nx = P.steps.find((s) => s.need > P.stars), pos = P.steps.reduce((a, s, i) => { const lo = i ? P.steps[i - 1].need : 0; return P.stars >= s.need ? i + 1 : P.stars > lo || !i ? Math.max(a, i + Math.max(0, P.stars - lo) / (s.need - lo)) : a; }, 0) / P.steps.length * 100;
    const bar = h("div", "pbar", css(h("i"), { width: pos + "%" })); bar.setAttribute("role", "img"); lab(bar, "Зірок у казані: " + P.stars);
    main.append(h("section", "potc", img("kulish", "kaz"), h("div", "", h("p", "pot-n", h("b", "", P.stars), img("⭐"), " у твоєму казані"), h("p", "", nx ? "Ще " + (nx.need - P.stars) + " — і буде нова страва: " + nx.name + "!" : "Казан повний! Весь стіл накрито!"), bar, h("div", "psteps", P.steps.map((s) => h("span", P.stars >= s.need ? "ok" : "", img(s.pic), h("small", "", s.name)))))));
    if (!mates.names) return main.append(h("p", "lead", "Кожна твоя зірка наповнює казан. Збери всі 144 — і накриємо весь стіл!"));
    main.append(h("h1", "", "Хто де на мапі"), h("div", "kids", mates.kids.map((k) => { const s = ST[k.st - 1], c = h("article", "kid" + (k.me ? " me" : ""), h("span", "av", k.av), h("div", "", h("b", "", k.name + (k.me ? " (це ти)" : "")), h("small", "", k.go ? s.name : "ще не почав(-ла)"), h("span", "kd", k.dishes.map((d) => img(ST[d - 1].dish))))); c.style.setProperty("--c", s.color);
      if (!k.me) { const b = btn("clap" + (k.clap ? " ok" : ""), async () => { if (k.clap) return; const r = await send({ act: "clap", id: k.id }); if (r.ok) { k.clap = true; b.classList.add("ok"); beep(true); toast(img("👏"), k.name + " побачить твої оплески!"); news(r.new); } }, img("👏")); c.append(lab(b, "Поплескати: " + k.name)); } return c; })));
  }

  addEventListener("hashchange", route);
  if (BOOT.st && open(BOOT.st + "-1")) history.replaceState(null, "", "#mapa");
  route();
  if (BOOT.st && ST[BOOT.st - 1]) station(ST[BOOT.st - 1]);
  window.HRA.dbg = { E, play, open: () => S };
})();
