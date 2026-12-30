/* Ігровий рушій уроку: слайди, ігри, тест, картки, квест. Працює і в кабінеті, і у вивантаженому файлі. */
(function () {
  "use strict";
  const KL = window.KL = window.KL || {};
  const $ = (s, r) => (r || document).querySelector(s);
  /* У стилі 5–7 класів емодзі біля тексту зайві; якщо емодзі — єдиний вміст, він лишається */
  const EMO = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u20E3\u200D]/gu;
  const clean = (t) => { if (!KL.senior || typeof t !== "string") return t; const c = t.replace(EMO, ""); return c.trim() ? c.replace(/ {2,}/g, " ") : t; };
  const el = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(clean(k)));
    return e;
  };
  KL.el = el;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  KL.shuffle = shuffle;
  let PRAISE = ["Молодець! 🌟", "Чудово! 🎉", "Так тримати! 💪", "Супер! 🚀", "Розумничка! 🦉", "Браво! 👏"];
  let TRY = ["Спробуй ще! 🙂", "Майже! Подумай ще 🤔", "Не здавайся! 💪"];
  KL.setTone = (praise, retry) => { PRAISE = praise; TRY = retry; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  /* ---------- звуки та озвучення ---------- */
  let actx;
  KL.beep = function (ok) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const notes = ok ? [523, 659, 784] : [300, 220];
      notes.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = ok ? "triangle" : "sawtooth"; o.frequency.value = f;
        g.gain.setValueAtTime(.12, actx.currentTime + i * .1); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + i * .1 + .18);
        o.connect(g).connect(actx.destination); o.start(actx.currentTime + i * .1); o.stop(actx.currentTime + i * .1 + .2);
      });
    } catch (e) { /* без звуку */ }
  };
  /* Озвучення. Українські частини — українським голосом, англійські — англійським.
     Якщо в браузері немає потрібного голосу (часто Chrome на Windows без української),
     звук бере сервер кабінету (KL.ttsUrl) — mp3 кешується. */
  let VOICES = [];
  const loadVoices = () => { try { VOICES = speechSynthesis.getVoices() || []; } catch (e) { VOICES = []; } };
  if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener("voiceschanged", loadVoices); }
  const voiceFor = (lang) => { if (!VOICES.length) loadVoices(); return VOICES.find(v => v.lang && v.lang.toLowerCase().replace("_", "-").startsWith(lang)); };
  let sayToken = 0, sayAudio = null;
  KL.stopSay = function () {
    sayToken++;
    if (sayAudio) { try { sayAudio.pause(); } catch (e) { /* */ } sayAudio = null; }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  };
  const splitLang = (text, pitch) => {
    const clean = String(text).replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u20E3\u200D]/gu, " ").replace(/\s+/g, " ");
    const parts = (clean.match(/[A-Za-z][A-Za-z0-9'’!?.,;:\- ]*|[^A-Za-z]+/g) || [clean])
      .filter(p => /[\p{L}\d]/u.test(p))
      .map(p => ({ text: p.trim(), lang: /[A-Za-z]/.test(p) ? "en" : "uk" }));
    // сусідні частини однієї мови не розриваємо
    const queue = [];
    parts.forEach(p => { p.pitch = pitch || 1; const last = queue[queue.length - 1]; if (last && last.lang === p.lang) last.text += " " + p.text; else queue.push(p); });
    return queue;
  };
  /* Прочитати кілька реплік поспіль: [{text, pitch}] або рядки. Повертає Promise-подібний колбек onDone. */
  KL.sayLines = function (lines, onLine) {
    KL.stopSay();
    const token = sayToken;
    const queue = [];
    lines.forEach((ln, k) => {
      const o = typeof ln === "string" ? { text: ln } : ln;
      splitLang(o.text, o.pitch).forEach((p, j) => { p.line = j === 0 ? k : null; queue.push(p); });
    });
    run(queue, token, onLine);
  };
  KL.say = function (text, force) {
    if (!text || (KL.senior && !force)) return;  // старшим вголос читаємо лише на прохання
    KL.sayLines([String(text)]);
  };
  function run(queue, token, onLine) {
    const hasSynth = "speechSynthesis" in window;
    const next = (i) => {
      if (token !== sayToken) return;
      if (i >= queue.length) { if (onLine) onLine(-1); return; }
      const p = queue[i];
      if (onLine && p.line != null) onLine(p.line);
      const v = hasSynth ? (p.lang === "en" ? (voiceFor("en-gb") || voiceFor("en")) : voiceFor("uk")) : null;
      if (v) {
        const u = new SpeechSynthesisUtterance(p.text);
        u.voice = v; u.lang = v.lang; u.rate = p.lang === "en" ? .8 : .9; u.pitch = p.pitch || 1;
        u.onend = () => next(i + 1); u.onerror = () => next(i + 1);
        speechSynthesis.speak(u);
      } else if (KL.ttsUrl) {
        const a = new Audio(KL.ttsUrl + "?lang=" + p.lang + "&t=" + encodeURIComponent(p.text));
        sayAudio = a;
        a.onended = () => next(i + 1);
        a.onerror = () => { KL.ttsFail && KL.ttsFail(); next(i + 1); };
        a.play().catch(() => next(i + 1));
      } else if (hasSynth) {
        const u = new SpeechSynthesisUtterance(p.text);
        u.lang = p.lang === "en" ? "en-GB" : "uk-UA"; u.rate = .9;
        u.onend = () => next(i + 1); u.onerror = () => next(i + 1);
        speechSynthesis.speak(u);
      }
    };
    next(0);
  }
  const sayBtn = (text) => el("button", { class: "say", title: "Послухати", type: "button", onclick: (e) => { e.stopPropagation(); KL.say(text, true); } }, "🔊");
  KL.sayBtn = sayBtn;
  KL.confetti = function (n) {
    const em = ["🎉", "⭐", "🌟", "🎈", "✨", "🍬"];
    for (let i = 0; i < (n || 24); i++) {
      const c = el("div", { class: "confetti" }, pick(em));
      c.style.left = Math.random() * 100 + "vw"; c.style.animationDelay = Math.random() * .6 + "s";
      document.body.append(c); setTimeout(() => c.remove(), 3200);
    }
  };
  /* Звіт про активність у кабінет (у вивантаженому файлі — тихо ігнорується) */
  KL.report = function (kind, score) {
    if (!KL.reportUrl) return;
    fetch(KL.reportUrl, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lesson_id: KL.lessonId, kind, score: score || 0 }) })
      .then(r => r.json()).then(d => { if (d && d.stars != null) { const s = $("#my-stars"); if (s) s.textContent = d.stars; } })
      .catch(() => {});
  };
  function finish(box, text, onDone, score) {
    KL.beep(true); KL.confetti();
    box.append(el("div", { class: "result" }, text || pick(PRAISE)));
    if (onDone) onDone(score == null ? 100 : score);
  }

  /* ---------- СЛАЙДИ ---------- */
  KL.slides = function (root, slides, opts) {
    opts = opts || {};
    root.innerHTML = "";
    root.classList.add("slides");
    let i = 0;
    const nodes = slides.map((s) => {
      if (KL.senior && KL.slideSenior) return KL.slideSenior(s, opts.lesson || {}, opts);
      const d = el("div", { class: "slide" });
      d.append(el("div", { class: "s-em" }, s.emoji || "📘"));
      d.append(el("h2", {}, s.title || ""));
      if (s.text) d.append(el("p", {}, s.text));
      if (s.items && s.kind === "words") {
        const w = el("div", { class: "words" });
        s.items.forEach(it => w.append(el("div", { class: "word", onclick: () => KL.say(it.w) }, el("span", {}, it.e), it.w, it.t ? el("small", { class: "wt" }, it.t) : "")));
        d.append(w);
      } else if (s.kind === "dialogue" && s.items) {
        const box = el("div", { class: "dialogue" });
        const rows = s.items.map((it, k) => el("div", { class: "dline " + (k % 2 ? "r" : "l") },
          el("span", { class: "dwho" }, (it.e || "🙂") + " " + (it.who || "")),
          el("span", { class: "dbub", onclick: () => KL.say(it.en) }, it.en, it.uk ? el("small", {}, it.uk) : "")));
        rows.forEach(r => box.append(r));
        const pitches = {}; let np = 0;
        const play = el("button", { class: "btn ok", type: "button", onclick: () => {
          KL.sayLines(s.items.map(it => { if (!(it.who in pitches)) pitches[it.who] = [1, 1.35, .8, 1.2][np++ % 4]; return { text: it.en, pitch: pitches[it.who] }; }),
            (k) => rows.forEach((r, j) => r.classList.toggle("now", j === k)));
        } }, "▶ Слухати діалог");
        d.append(box, el("div", { style: "margin-top:10px" }, play));
      } else if (s.items) {
        d.append(el("ul", { class: "say-list" }, s.items.map(t => el("li", { onclick: () => KL.say(t) }, t))));
      }
      if (s.kind === "riddle") {
        const a = el("div", { class: "answer" }, "Відповідь: " + s.answer);
        d.append(el("button", { class: "btn warn", type: "button", onclick: () => { a.classList.add("show"); KL.beep(true); } }, "Показати відгадку"), a);
      }
      if (s.kind === "games" && opts.onGames) d.append(el("button", { class: "btn ok lg", type: "button", onclick: opts.onGames }, "🎮 До ігор"));
      const txt = [s.title, s.text, (s.items || []).map(x => x.w || x.en || x).join(". ")].filter(Boolean).join(". ");
      if (s.kind !== "dialogue") d.append(el("div", { style: "margin-top:12px" }, sayBtn(txt)));
      return d;
    });
    nodes.forEach(n => root.append(n));
    const dots = el("div", { class: "dots" }, slides.map(() => el("i")));
    const counter = el("b", {}, "");
    const nav = el("div", { class: "nav no-print" },
      el("button", { class: "btn sec sm", type: "button", onclick: () => go(i - 1) }, "◀"),
      dots, counter,
      el("button", { class: "btn sm", type: "button", onclick: () => go(i + 1) }, "▶"));
    root.append(nav);
    function go(n) {
      i = Math.max(0, Math.min(slides.length - 1, n));
      nodes.forEach((x, k) => x.classList.toggle("on", k === i));
      [...dots.children].forEach((x, k) => x.classList.toggle("on", k === i));
      counter.textContent = (i + 1) + " / " + slides.length;
      if (nodes[i] && nodes[i].onshow) nodes[i].onshow();
      if (i === slides.length - 1) KL.report("view", 1);
    }
    root.tabIndex = 0;
    const keys = (e) => {
      if (["INPUT", "TEXTAREA"].includes((e.target.tagName || ""))) return;
      if (!root.offsetParent && !document.body.classList.contains("present")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { go(i + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { go(i - 1); e.preventDefault(); }
    };
    document.addEventListener("keydown", keys);
    let sx = null;
    root.addEventListener("touchstart", e => sx = e.touches[0].clientX);
    root.addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1)); sx = null; });
    go(0);
    return { go };
  };

  /* ---------- ІГРИ ---------- */
  const G = KL.games = {};

  G.match = function (box, g, done) {
    const left = shuffle(g.pairs.map((p, k) => ({ t: p[0], k })));
    const right = shuffle(g.pairs.map((p, k) => ({ t: p[1], k })));
    const fb = el("div", { class: "fb" });
    let sel = null, left_n = g.pairs.length;
    const mk = (it, side) => {
      const c = el("div", { class: "chip" + (String(it.t).length <= 3 ? " big" : "") }, it.t);
      c.onclick = () => {
        if (c.classList.contains("done")) return;
        if (!sel || sel.side === side) { if (sel) sel.c.classList.remove("sel"); sel = { c, it, side }; c.classList.add("sel"); KL.say(it.t); return; }
        if (sel.it.k === it.k) {
          c.classList.add("done"); sel.c.classList.add("done"); sel.c.classList.remove("sel");
          fb.className = "fb ok"; fb.textContent = pick(PRAISE); KL.beep(true); left_n--;
          if (!left_n) finish(box, "Усі пари знайдено! 🎉", done);
        } else { c.classList.add("wrong"); sel.c.classList.add("wrong"); fb.className = "fb bad"; fb.textContent = pick(TRY); KL.beep(false);
          const a = c, b = sel.c; setTimeout(() => { a.classList.remove("wrong"); b.classList.remove("wrong", "sel"); }, 400); }
        sel = null;
      };
      return c;
    };
    box.append(el("div", { class: "cols2" }, el("div", { class: "chips" }, left.map(x => mk(x, "L"))), el("div", { class: "chips" }, right.map(x => mk(x, "R")))), fb);
  };

  G.memory = function (box, g, done) {
    const cards = shuffle(g.pairs.flatMap((p, k) => [{ t: p[0], k }, { t: p[1], k }]));
    const grid = el("div", { class: "mem-grid" });
    let open = [], found = 0, moves = 0;
    const info = el("div", { class: "fb" });
    cards.forEach(c => {
      const d = el("div", { class: "mem" }, "❓");
      d.onclick = () => {
        if (d.classList.contains("open") || d.classList.contains("gone") || open.length === 2) return;
        d.classList.add("open"); d.textContent = c.t; open.push({ d, c }); KL.say(c.t);
        if (open.length === 2) {
          moves++;
          const [a, b] = open;
          if (a.c.k === b.c.k) { setTimeout(() => { a.d.classList.add("gone"); b.d.classList.add("gone"); open = []; found++; KL.beep(true);
            if (found === g.pairs.length) finish(box, `Знайдено всі пари за ${moves} ходів! 🧠`, done, Math.max(40, 100 - (moves - found) * 8)); }, 350); }
          else setTimeout(() => { a.d.classList.remove("open"); b.d.classList.remove("open"); a.d.textContent = "❓"; b.d.textContent = "❓"; open = []; }, 900);
        }
      };
      grid.append(d);
    });
    box.append(grid, info);
  };

  G.sort = function (box, g, done) {
    const pool = el("div", { class: "chips" });
    const fb = el("div", { class: "fb" });
    let sel = null, left = g.items.length, errors = 0;
    const bks = g.buckets.map((name, bi) => {
      const b = el("div", { class: "bucket" }, el("h4", {}, name));
      const inner = el("div", { class: "chips" }); b.append(inner);
      b.onclick = () => {
        if (!sel) { fb.className = "fb"; fb.textContent = clean("Спочатку вибери слово 👆"); return; }
        if (sel.it[1] === bi) { sel.c.classList.remove("sel"); sel.c.classList.add("done"); inner.append(sel.c); left--; KL.beep(true);
          fb.className = "fb ok"; fb.textContent = pick(PRAISE);
          if (!left) finish(box, "Все розсортовано! 🗂️", done, Math.max(30, 100 - errors * 10)); }
        else { errors++; sel.c.classList.add("wrong"); KL.beep(false); fb.className = "fb bad"; fb.textContent = pick(TRY); const c = sel.c; setTimeout(() => c.classList.remove("wrong"), 400); }
        sel.c.classList.remove("sel"); sel = null;
      };
      return b;
    });
    shuffle(g.items).forEach(it => {
      const c = el("div", { class: "chip" }, it[0]);
      c.onclick = (e) => { e.stopPropagation(); if (c.classList.contains("done")) return; if (sel) sel.c.classList.remove("sel"); sel = { c, it }; c.classList.add("sel"); KL.say(it[0]); };
      pool.append(c);
    });
    box.append(el("p", { class: "muted" }, "Натисни на слово, а потім на кошик, куди воно належить."), pool, el("div", { class: "buckets" }, bks), fb);
  };

  G.order = function (box, g, done) {
    const target = g.items.slice();
    const line = el("div", { class: "chips", style: "min-height:60px;background:#f8f9ff;border-radius:16px;padding:8px" });
    const pool = el("div", { class: "chips" });
    const fb = el("div", { class: "fb" });
    let pos = 0, errors = 0;
    shuffle(target.map((t, k) => ({ t, k }))).forEach(it => {
      const c = el("div", { class: "chip" }, it.t);
      c.onclick = () => {
        if (target[pos] === it.t) { line.append(c); c.classList.add("done"); c.onclick = null; pos++; KL.beep(true); fb.className = "fb ok"; fb.textContent = pick(PRAISE);
          if (pos === target.length) finish(box, "Правильний порядок! 🧩", done, Math.max(30, 100 - errors * 10)); }
        else { errors++; c.classList.add("wrong"); KL.beep(false); fb.className = "fb bad"; fb.textContent = pick(TRY); setTimeout(() => c.classList.remove("wrong"), 400); }
      };
      pool.append(c);
    });
    box.append(el("p", { class: "muted" }, "Натискай по черзі в правильному порядку."), line, pool, fb);
  };

  G.find = function (box, g, done) {
    const grid = el("div", { class: "find-grid" });
    let need = g.grid.filter(x => x === g.target).length, errors = 0;
    const fb = el("div", { class: "fb" }, `Знайди ${need} букв ${g.target}`);
    g.grid.forEach(ch => {
      const c = el("div", { class: "chip" }, ch);
      c.onclick = () => {
        if (c.classList.contains("done")) return;
        if (ch === g.target) { c.classList.add("done"); need--; KL.beep(true); fb.className = "fb ok"; fb.textContent = need ? `Ще ${need}!` : "";
          if (!need) finish(box, "Усі знайдено! 🔍", done, Math.max(30, 100 - errors * 10)); }
        else { errors++; c.classList.add("wrong"); KL.beep(false); setTimeout(() => c.classList.remove("wrong"), 400); }
      };
      grid.append(c);
    });
    box.append(grid, fb);
  };

  G.truefalse = function (box, g, done) {
    let i = 0, score = 0;
    const st = el("div", { class: "quiz-q" });
    const fb = el("div", { class: "fb" });
    const btns = el("div", { class: "row" },
      el("button", { class: "btn ok lg", type: "button", onclick: () => ans(true) }, "👍 Правда"),
      el("button", { class: "btn bad lg", type: "button", onclick: () => ans(false) }, "👎 Неправда"));
    function show() { st.innerHTML = ""; st.append(sayBtn(g.items[i][0]), el("span", {}, g.items[i][0])); }
    function ans(v) {
      const ok = v === g.items[i][1]; if (ok) score++;
      KL.beep(ok); fb.className = "fb " + (ok ? "ok" : "bad"); fb.textContent = ok ? pick(PRAISE) : "Ні, це " + (g.items[i][1] ? "правда" : "неправда");
      i++; if (i < g.items.length) setTimeout(show, 700); else { btns.remove(); finish(box, `Правильно ${score} з ${g.items.length}`, done, Math.round(100 * score / g.items.length)); }
    }
    show();
    box.append(st, btns, fb);
  };

  G.wordbuild = function (box, g, done) {
    let wi = 0, errors = 0;
    const area = el("div");
    const fb = el("div", { class: "fb" });
    function next() {
      area.innerHTML = "";
      if (wi >= g.words.length) { finish(box, "Усі слова складено! 🔤", done, Math.max(30, 100 - errors * 5)); return; }
      const [word, emo] = g.words[wi];
      const letters = word.toUpperCase().split("");
      const line = el("div", { class: "chips", style: "min-height:60px;background:#f8f9ff;border-radius:16px;padding:8px" });
      const pool = el("div", { class: "chips" });
      let pos = 0;
      shuffle(letters.map((l, k) => ({ l, k }))).forEach(it => {
        const c = el("div", { class: "chip big" }, it.l);
        c.onclick = () => {
          if (letters[pos] === it.l) { line.append(c); c.classList.add("done"); c.onclick = null; pos++; KL.beep(true);
            if (pos === letters.length) { fb.className = "fb ok"; fb.textContent = pick(PRAISE) + " " + word; KL.say(word); wi++; setTimeout(next, 1100); } }
          else { errors++; c.classList.add("wrong"); KL.beep(false); setTimeout(() => c.classList.remove("wrong"), 400); }
        };
        pool.append(c);
      });
      area.append(emo ? el("div", { style: "font-size:" + (emo.length > 4 ? 20 : 70) + "px;margin:8px 0" }, emo) : null, el("div", { class: "row" }, KL.senior ? null : sayBtn(word), el("span", { class: "muted" }, `Слово ${wi + 1} з ${g.words.length}`)), line, pool);
    }
    next();
    box.append(area, fb);
  };

  KL.game = function (root, g, done) {
    const box = el("div", { class: "game" });
    const icons = KL.senior ? {} : { match: "🔗", memory: "🧠", sort: "🗂️", order: "🔢", find: "🔍", truefalse: "👍", wordbuild: "🔤" };
    box.append(el("h3", {}, el("span", {}, icons[g.type] || (KL.senior ? "" : "🎮")), g.title || "Гра",
      el("button", { class: "btn sec sm right no-print", type: "button", onclick: () => { const n = el("div"); box.replaceWith(n); KL.game(n, g, done); } }, "↻ Заново")));
    (G[g.type] || ((b) => b.append("Невідомий тип гри")))(box, g, (s) => { KL.report("game", s); if (done) done(s); });
    root.append(box);
    return box;
  };

  /* ---------- ТЕСТ / ВІКТОРИНА ---------- */
  KL.quiz = function (root, questions, onDone, opts) {
    opts = opts || {};
    root.innerHTML = "";
    if (!questions || !questions.length) { root.append(el("p", { class: "muted" }, "Тест ще не додано.")); return; }
    let i = 0, score = 0;
    const answers = [];
    const bar = el("div", { class: "progress" }, el("i", { style: "width:0%" }));
    const qbox = el("div");
    root.append(bar, qbox);
    function show() {
      const Q = questions[i];
      qbox.innerHTML = "";
      bar.firstChild.style.width = (100 * i / questions.length) + "%";
      qbox.append(el("div", { class: "muted" }, `Запитання ${i + 1} з ${questions.length}`));
      qbox.append(el("div", { class: "quiz-q" }, sayBtn(Q.q + ". " + Q.options.join(", ")), el("span", {}, Q.q)));
      const opts_el = el("div", { class: "quiz-opts" });
      let locked = false;
      Q.options.forEach((o, k) => {
        const b = el("button", { class: "quiz-opt", type: "button" }, o);
        b.onclick = () => {
          if (locked) return; locked = true;
          const ok = k === Q.answer; if (ok) score++;
          answers.push(k);
          b.classList.add(ok ? "right" : "wrongo");
          if (!ok && !opts.exam) opts_el.children[Q.answer].classList.add("right");
          KL.beep(ok);
          setTimeout(() => { i++; if (i < questions.length) show(); else end(); }, ok ? 700 : 1300);
        };
        opts_el.append(b);
      });
      qbox.append(opts_el);
    }
    function end() {
      bar.firstChild.style.width = "100%";
      qbox.innerHTML = "";
      const pct = Math.round(100 * score / questions.length);
      const stars = pct >= 90 ? 3 : pct >= 60 ? 2 : pct > 0 ? 1 : 0;
      qbox.append(el("div", { style: "text-align:center" },
        el("div", { style: "font-size:" + (KL.senior ? 44 : 70) + "px" }, KL.senior ? pct + "%" : "⭐".repeat(stars) || "🙂"),
        el("h2", {}, `Правильно ${score} з ${questions.length}`),
        el("p", {}, KL.senior ? (pct >= 90 ? "Тему засвоєно." : pct >= 60 ? "Добра основа. Переглянь питання, де були помилки." : "Повернись до слайдів і спробуй ще раз.") : pct >= 90 ? "Неймовірно! Ти справжній знавець! 🏆" : pct >= 60 ? "Добре! Ще трішки — і буде ідеально! 👍" : "Повтори урок і спробуй ще раз 💪"),
        el("button", { class: "btn sec no-print", type: "button", onclick: () => KL.quiz(root, questions, onDone, opts) }, "↻ Пройти ще раз")));
      if (pct >= 60) KL.confetti();
      if (onDone) onDone(score, questions.length, answers);
    }
    show();
  };

  /* ---------- КАРТКИ ---------- */
  KL.cards = function (root, cards) {
    root.innerHTML = "";
    if (!cards || !cards.length) { root.append(el("p", { class: "muted" }, "Карток немає.")); return; }
    const g = el("div", { class: "flash-grid" });
    cards.forEach(c => {
      const isEmo = String(c.front).length <= 4;
      const f = el("div", { class: "fcard" }, el("div", { class: "in" }, el("div", { class: "f" + (isEmo ? " emo" : "") }, c.front), el("div", { class: "b" }, c.back)));
      f.onclick = () => { f.classList.toggle("flip"); if (f.classList.contains("flip")) KL.say(c.back); };
      g.append(f);
    });
    root.append(el("p", { class: "muted" }, KL.senior ? "Згадай визначення, а потім переверни картку." : "Натисни на картку, щоб перевернути її. Спершу вгадай, що на звороті!"), g);
    KL.report("cards", 1);
  };

  /* ---------- КВЕСТ ---------- */
  KL.quest = function (root, L) {
    root.innerHTML = "";
    const stations = [];
    const facts = L.facts || [];
    stations.push({ ico: "🏁", title: KL.senior ? "Орієнтування" : "Старт: прочитай і послухай", run: (b, next) => {
      b.append(el("p", {}, L.goal || ""), el("ul", {}, facts.map(f => el("li", {}, f))), sayBtn(facts.join(". ")),
        el("div", { style: "margin-top:12px" }, el("button", { class: "btn ok", type: "button", onclick: next }, KL.senior ? "Почати" : "Вирушаємо! 🚀")));
    } });
    (L.games || []).slice(0, 3).forEach(g => stations.push({ ico: "🎮", title: g.title, run: (b, next) => {
      KL.game(b, g, () => b.append(el("button", { class: "btn ok", type: "button", onclick: next }, "Далі ➡️")));
    } }));
    const qs = (L.quiz || []).slice(0, 3);
    if (qs.length) stations.push({ ico: "❓", title: KL.senior ? "Три запитання" : "Запитання мудрої Сови", run: (b, next) => {
      KL.quiz(b, qs, () => b.append(el("div", { style: "text-align:center;margin-top:10px" }, el("button", { class: "btn ok", type: "button", onclick: next }, "Далі ➡️"))));
    } });
    (L.riddles || []).slice(0, 1).forEach(([r, a]) => stations.push({ ico: "🧩", title: "Загадка-ключ", run: (b, next) => {
      const inp = el("input", { placeholder: "Твоя відгадка" });
      const fb = el("div", { class: "fb" });
      b.append(el("div", { class: "quiz-q" }, sayBtn(r), r), inp, el("div", { class: "row", style: "margin-top:8px" },
        el("button", { class: "btn", type: "button", onclick: () => { const ok = inp.value.trim().toLowerCase().includes(a.toLowerCase().slice(0, 4)); KL.beep(ok); fb.className = "fb " + (ok ? "ok" : "bad"); fb.textContent = ok ? "Правильно! " + a : "Підказка: перша буква «" + a[0].toUpperCase() + "»"; if (ok) setTimeout(next, 900); } }, "Перевірити"),
        el("button", { class: "btn sec", type: "button", onclick: () => { fb.textContent = "Відгадка: " + a; setTimeout(next, 1500); } }, "Здаюся")), fb);
    } }));
    stations.push({ ico: "🏆", title: KL.senior ? "Фінал" : "Скарб знайдено!", run: (b) => {
      if (KL.senior) { b.append(el("h2", {}, "Квест пройдено"), el("p", {}, "Усі етапи завершено, +2 зірки до рейтингу.")); KL.confetti(); KL.report("quest", 100); return; }
      b.append(el("div", { style: "text-align:center" }, el("div", { style: "font-size:100px" }, "🏆"), el("h2", {}, "Квест пройдено!"), el("p", {}, "Ти отримуєш зірочку ⭐ за сміливість і знання!")));
      KL.confetti(40); KL.report("quest", 100);
    } });
    const map = el("div", { class: "quest-map" });
    const body = el("div", { class: "game" });
    root.append(el("p", { class: "muted" }, KL.senior ? "Пройди етапи один за одним." : "Пройди всі станції, щоб знайти скарб!"), map, body);
    let cur = 0;
    function draw() {
      map.innerHTML = "";
      stations.forEach((s, k) => { if (k) map.append(el("div", { class: "qpath" })); map.append(el("div", { class: "qstation" + (k < cur ? " done" : k === cur ? " cur" : ""), title: s.title }, KL.senior ? String(k + 1) : k < cur ? "✅" : s.ico)); });
      body.innerHTML = ""; body.append(el("h3", {}, (KL.senior ? "" : stations[cur].ico + " ") + stations[cur].title));
      stations[cur].run(body, () => { cur++; draw(); });
    }
    draw();
  };

  /* ---------- Збирання сторінки уроку ---------- */
  KL.mountLesson = function (L) {
    const tabs = document.querySelectorAll("[data-tab]");
    const show = (name) => {
      tabs.forEach(t => t.classList.toggle("on", t.dataset.tab === name));
      document.querySelectorAll(".pane").forEach(p => p.classList.toggle("on", p.id === "pane-" + name));
      if (name === "games" && !$("#pane-games").dataset.ready) { $("#pane-games").dataset.ready = 1; (L.games || []).forEach(g => KL.game($("#pane-games"), g)); if (!(L.games || []).length) $("#pane-games").append(el("p", { class: "muted" }, "Ігор ще немає.")); }
      if (name === "quiz" && !$("#pane-quiz").dataset.ready) { $("#pane-quiz").dataset.ready = 1; KL.quiz($("#quiz-box"), L.quiz, (s, t, a) => { if (KL.onQuiz) KL.onQuiz(s, t, a); }); }
      if (name === "cards" && !$("#pane-cards").dataset.ready) { $("#pane-cards").dataset.ready = 1; KL.cards($("#pane-cards"), L.cards); }
      if (name === "quest" && !$("#pane-quest").dataset.ready) { $("#pane-quest").dataset.ready = 1; KL.quest($("#pane-quest"), L); }
      if (name === "model" && !$("#pane-model").dataset.ready && window.K3D) { $("#pane-model").dataset.ready = 1; K3D.mount($("#k3d-box"), L.model); }
      if (name === "sheet" && KL.onSheet) KL.onSheet();
      if (name === "lab" && !$("#pane-lab").dataset.ready && window.KLabs) { $("#pane-lab").dataset.ready = 1; window.KLabs.mountMany($("#pane-lab"), L.labs || []); }
      if (history.replaceState) history.replaceState(null, "", "#" + name);
    };
    tabs.forEach(t => t.addEventListener("click", () => show(t.dataset.tab)));
    KL.slides($("#slides"), L.slides || [], { onGames: () => show("games"), lesson: L });
    const start = (location.hash || "#lesson").slice(1);
    show(document.getElementById("pane-" + start) ? start : "lesson");
  };
})();
