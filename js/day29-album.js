"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const exam = query.get("exam") === "ege" ? "ege" : "oge";
  const moscowDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const scenes = [
    ["Огонёк надежды", "В тот вечер улица потемнела. Один за другим зажглись фонари, и на мостовой появились первые золотые отражения."],
    ["Пекарня Марты", "У Марты снова заработала печь. Пока на лавках остывали сладости, вся пекарня наполнилась запахом пряников."],
    ["Новогодняя почта", "Каждое письмо нашло свою ячейку. На почте снова знали, куда отправлять праздничные поздравления."],
    ["Мастерская игрушек", "Маленькие шестерёнки встали на места. Починенный механизм закрутился, и мастерская ожила."],
    ["Доставка ёлки", "Сани добрались до площади по заснеженным улицам. Главную ёлку установили там, где жители встретят Новый год."],
    ["За подарками к звёздам", "Финн взобрался на ярмарочный столб, а все упавшие подарки вернулись из сугробов."],
    ["Волна праздничного света", "Огонёк пробежал по гирляндам над площадью. За каждой новой вспышкой становилось видно ещё немного города."],
    ["Зимняя оранжерея", "В оранжерею вернулось тепло. Маленькие ёлочки и сосны снова смогли расти среди зимы."],
    ["Мост через ледяную реку", "Над рекой снова сошлись пролёты моста. Дорога на другой берег открылась."],
    ["Звёздная лестница", "Созвездия сложились в ступени. По ним удалось подняться туда, где сияла небесная звезда."],
    ["Пульт оранжереи", "На пульте выставили нужный режим. Теперь в оранжерее достаточно света, воды и тепла для молодых деревьев."],
    ["Обсерватория", "Старинный прибор снова помог наблюдать небо. В обсерватории нашёлся чертёж, который позже пригодился часовщику."],
    ["Праздничные арки", "На аллее загоралась арка за аркой. Под освещёнными сводами можно было пройти дальше в город."],
    ["Разбитая звезда", "Если присмотреться к витражу, ещё видны линии между осколками. Когда они сошлись, звезда засветилась целиком."],
    ["Библиотека теорем", "Среди рядов книг нужные корешки выдавал тонкий золотистый свет. Книги помогли продолжить путь."],
    ["Архив праздников", "В архиве снова порядок. Гирлянды, открытки и другие праздничные вещи разложены по своим коробкам."],
    ["Сломанные игрушки", "На верстаке лежали игрушки с потерянными деталями. К концу дня снова поехал поезд и ожил щелкунчик."],
    ["Лабиринт", "Огонёк добрался до выхода из снежного сада, пройдя через ворота, спрятанные между заснеженными елями."],
    ["Зеркала огней", "В зале зеркал легко было перепутать отражения. Верные отражения помогли вернуть сияние."],
    ["Сейф часовщика", "Когда замок щёлкнул, дверца открылась. За ней ждал золотой ключ часовщика."],
    ["Испытание хранителя", "Печати заняли свои места, и на ледяных воротах зажглись огни."],
    ["Репетиция", "Колокольчик, барабан и треугольник сыграли по очереди. Наконец оркестр исполнил праздничную фразу целиком."],
    ["Ошибка мастера", "В мастерской исправили записи на чертежах. Теперь было понятно, как запустить механизм башни."],
    ["Сердце Нового года", "Последние искры встали в гнёзда. Сердце Хронбурга забилось, и башенные часы снова пошли."],
    ["Праздничная почта", "Как только часы пошли, Тик принёс первые поздравления. На почте ждали три конверта с новогодними открытками."],
    ["Музыкальная шкатулка", "На сцене у ёлки поставили шкатулку. Её завели и послушали мелодии, из которых можно выбрать музыку к празднику."],
    ["Мастерская украшений", "В мастерской наконец достали подаренные игрушки и развесили их по веткам. С разных сторон ёлка выглядит по-разному."],
    ["Подарки и благодарности", "Марта, Финн и часовщик оставили на площади три коробки. Вместе с подарками внутри ждали письма."]
  ];
  const comparisons = new Set([1, 2, 4, 9, 20]);
  const storageKey = "chronburg:2026:album29:" + exam + ":v1";
  const collection = window.ChronburgCollection;
  const album = $("album");
  const spread = $("albumSpread");
  const index = $("albumIndex");
  const photo = $("albumPhoto");
  const previous = $("previousPhoto");
  const next = $("nextPhoto");
  let page = readPage();
  let earlier = false;
  let available = null;

  $("mapLink").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
  window.ChronburgCollection.mount($("chronburgCollection"), exam);

  for (const [position, scene] of scenes.entries()) {
    const option = new Option((position + 1) + " декабря · " + scene[0], String(position));
    index.add(option);
  }

  function readPage() {
    try {
      const raw = preview ? null : localStorage.getItem(storageKey);
      const saved = Number(raw);
      return Number.isInteger(saved) && saved >= 0 && saved < scenes.length ? saved : 0;
    } catch { return 0; }
  }

  function savePage() {
    if (preview) return;
    try { localStorage.setItem(storageKey, String(page)); }
    catch { /* The album can still be viewed when storage is disabled. */ }
  }

  function refreshDate() {
    const parts = Object.fromEntries(moscowDate.formatToParts(new Date()).map(({type, value}) => [type, value]));
    const released = preview || [parts.year, parts.month, parts.day].join("-") >= "2026-12-29";
    if (available === released) return;
    available = released;
    album.hidden = !available;
    $("albumRelease").hidden = available;
    if (available) render();
  }

  function render() {
    const day = page + 1;
    const [title, memory] = scenes[page];
    const hasComparison = comparisons.has(day);
    const focus = document.activeElement;
    $("albumDate").textContent = day + " декабря";
    $("albumTitle").textContent = title;
    $("albumStory").textContent = memory;
    $("albumCompare").hidden = !hasComparison;
    renderPhoto();

    const toy = collection.ornaments(collection.earned(exam)).find(item => item.day === day);
    $("albumFind").hidden = !toy;
    if (toy) {
      $("albumOrnament").src = toy.file;
      $("albumOrnamentName").textContent = toy.name;
    }
    index.value = String(page);
    previous.disabled = page === 0;
    next.disabled = page === scenes.length - 1;
    if (!hasComparison && $("albumCompare").contains(focus)) album.focus({preventScroll: true});
    if (focus === previous && previous.disabled) next.focus({preventScroll: true});
    if (focus === next && next.disabled) previous.focus({preventScroll: true});
    $("albumStatus").textContent = "Кадр " + day + " из " + scenes.length + " · " + title;
  }

  function renderPhoto() {
    const day = page + 1;
    const label = comparisons.has(day) ? earlier ? " — до изменений" : " — после изменений" : "";
    const source = "assets/locations/day29_frame_" + String(day).padStart(2, "0") + (earlier ? "_before" : "") + ".webp";
    photo.alt = scenes[page][0] + label;
    if (photo.getAttribute("src") !== source) photo.src = source;
    $("beforePhoto").setAttribute("aria-pressed", String(earlier));
    $("afterPhoto").setAttribute("aria-pressed", String(!earlier));
  }

  function go(position) {
    refreshDate();
    if (!available || !Number.isInteger(position) || position < 0 || position >= scenes.length || position === page) return;
    const offset = position > page ? 6 : -6;
    page = position;
    earlier = false;
    savePage();
    render();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      spread.getAnimations().forEach(animation => animation.cancel());
      spread.animate([{opacity: .68, transform: "translateX(" + offset + "px)"}, {opacity: 1, transform: "none"}],
        {duration: 245, easing: "ease-out"});
    }
  }

  previous.addEventListener("click", () => go(page - 1));
  next.addEventListener("click", () => go(page + 1));
  index.addEventListener("change", () => go(Number(index.value)));
  $("beforePhoto").addEventListener("click", () => {
    earlier = true;
    renderPhoto();
  });
  $("afterPhoto").addEventListener("click", () => {
    earlier = false;
    renderPhoto();
  });
  album.addEventListener("keydown", event => {
    if (event.target === index || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    go(page + (event.key === "ArrowLeft" ? -1 : 1));
  });
  refreshDate();
  window.addEventListener("pageshow", refreshDate);
  setInterval(refreshDate, 30000);
})();
