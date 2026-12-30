/* Крамниця, відзнаки, казан і збереження успіхів у браузері */
window.BOOT = {"shop": [["rushnyk", "Рушник", 15, "", 0, 0, 0], ["kvity", "Соняшник", 20, "🌻", 79, 24, 10], ["hlechyk", "Глечик", 25, "hlechyk", 23, 51, 9], ["kit", "Котик", 30, "🐈", 52, 82, 13], ["khlib", "Паляниця", 30, "palianytsia", 34, 57, 12], ["svichka", "Свічка", 35, "🕯️", 48, 53, 7], ["kartyna", "Картина", 40, "🖼️", 38, 11, 13], ["knyhy", "Книжки", 40, "📚", 78, 53, 9], ["dzvinok", "Дзвоник", 45, "🔔", 56, 8, 7], ["skrypka", "Скрипка", 50, "🎻", 5, 30, 9], ["varenyky", "Вареники", 50, "varenyky", 55, 58, 14], ["kobzar", "Кошик", 55, "🧺", 7, 80, 12], ["pes", "Песик", 60, "🐶", 72, 80, 12], ["paska", "Паска", 60, "paska", 70, 52, 8], ["pivnyk", "Півник", 70, "🐓", 30, 80, 11], ["korovai", "Коровай", 90, "korovai", 41, 53, 15]], "ach": {"start": ["👣", "Перший крок", "Пройди перший рівень"], "gold": ["🥄", "Золота ложка", "Пройди рівень без жодної помилки"], "ten": ["🎯", "Десятка", "Пройди 10 рівнів"], "half": ["🗺️", "Пів дороги", "Пройди 24 рівні"], "all": ["🏆", "Чемпіон смаку", "Пройди всі 48 рівнів"], "mova": ["📖", "Мовознайко", "Збери страви станцій 1–6"], "lik": ["🧮", "Лічильник", "Збери страви станцій 7–11"], "self": ["🦸", "Сам собі кухар", "Пройди 5 рівнів без підказок"], "three": ["🔥", "Три дні поспіль", "Грай 3 дні поспіль"], "week": ["📅", "Смачний тиждень", "Грай 7 днів поспіль"], "catch": ["🧺", "Спритний кошик", "Зіграй у «Кошик» 5 разів"], "day": ["🍽️", "Страва дня", "Приготуй страву дня 5 разів"], "home": ["🏠", "Затишна світлиця", "Купи 6 речей для світлиці"], "poet": ["✨", "Поет", "Склади власний сенкан"], "pot": ["🍲", "Повний казан", "Збери всі 144 зірки"]}, "achk": ["start", "gold", "ten", "half", "all", "mova", "lik", "self", "three", "week", "catch", "day", "home", "poet", "pot"], "img": "img/", "demo": true, "name": "", "home": "#start", "homeName": "На обкладинку", "book": "", "dyplom": "dyplom.html", "teacher": "", "st": 0, "open": false, "sample": {"names": false, "pot": {"stars": 0, "top": 144, "kids": 1, "steps": [{"need": 5, "pic": "uzvar", "name": "узвар"}, {"need": 18, "pic": "varenyky", "name": "вареники"}, {"need": 36, "pic": "borshch", "name": "борщ"}, {"need": 65, "pic": "halushky", "name": "галушки"}, {"need": 101, "pic": "holubtsi", "name": "голубці"}, {"need": 144, "pic": "korovai", "name": "коровай"}]}, "kids": []}};
{
  const KEY = "smachni-pryhody", fresh = () => ({ lv: {}, g: 0, own: [], ach: [], hero: "vasylko", senkan: "", streak: 0, claps: 0, today: { dish: false, catch: [], claps: [] }, stars: 0 });
  const iso = (d) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  let keep = true, old = null, last = "";
  try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* немає сховища */ }
  const S = BOOT.state = Object.assign(fresh(), old && old.s);
  BOOT.open = !!(old && old.open); let day = old && old.day;
  const newDay = () => {                             // новий день: знову є «Страва дня», лічимо дні поспіль
    const now = new Date(), t = iso(now); if (day === t) return;
    const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    S.streak = day === iso(y) ? (S.streak || 0) + 1 : 1; S.today = fresh().today; day = t;
  };
  newDay();
  BOOT.save = () => { if (!keep) return; newDay(); const x = JSON.stringify({ s: S, open: BOOT.open, day }); if (x !== last) try { localStorage.setItem(KEY, x); last = x; } catch (e) { /* приватний режим */ } };
  setInterval(BOOT.save, 1500); addEventListener("pagehide", BOOT.save); document.addEventListener("visibilitychange", BOOT.save);
  BOOT.reset = () => { keep = false; try { localStorage.removeItem(KEY); } catch (e) { /* немає сховища */ } history.replaceState(null, "", location.pathname); location.reload(); };
}
