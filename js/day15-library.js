"use strict";

(function () {
  const DAY = 15;
  const formats = {
    oge: {title: "ОГЭ", order: [1, 8, 4]},
    ege: {title: "ЕГЭ профиль", order: [6, 3, 9, 0]}
  };
  const spines = [[38, 89, 49], [0, 100, 54], [192, 82, 50], [82, 93, 46], [306, 97, 49],
    [337, 84, 55], [138, 98, 53], [15, 91, 48], [198, 100, 44], [58, 89, 54]];
  // Indices keep the existing task order and saved progress tied to the same books.
  const shelfOrder = [
    [[15, 69, 25, -2], 0, [161, 82, 31], 1, [323, 84, 26], [213, 71, 33, 2],
      2, [37, 60, 31], 3, [352, 88, 34, -2], 4, [174, 76, 29]],
    [5, [210, 89, 35, -2], [36, 68, 23], 6, [328, 74, 30], 7,
      [195, 91, 28], [76, 71, 25, 2], 8, [363, 83, 33], 9, [284, 65, 34, 3]]
  ];
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const shelves = $("shelves");
  const dialog = $("taskDialog");
  const answer = $("answer");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load();
  let demo = null;
  let bank = null;
  let openedPair = null;
  let reserve = false;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);
  function makeSpine(tag, [hue, height, width, lean = 0]) {
    const book = document.createElement(tag);
    book.className = "library-spine";
    book.style.setProperty("--book-hue", hue + "deg");
    book.style.setProperty("--book-height", height + "%");
    book.style.setProperty("--book-width", width);
    if (lean) book.style.setProperty("--book-lean", lean + "deg");
    const image = new Image();
    image.src = "assets/locations/day15_book_spine.webp";
    image.alt = "";
    image.draggable = false;
    book.append(image);
    return book;
  }

  const books = spines.map((spine, index) => {
    const book = makeSpine("button", spine);
    book.type = "button";
    book.classList.add("library-book");
    book.setAttribute("aria-label", "Книга " + (index + 1));
    book.addEventListener("click", () => openBook(index));
    return book;
  });
  for (const order of shelfOrder) {
    const row = document.createElement("div");
    row.className = "library-row";
    row.append(...order.map(entry => {
      if (typeof entry === "number") return books[entry];
      const filler = makeSpine("span", entry);
      filler.setAttribute("aria-hidden", "true");
      return filler;
    }));
    shelves.append(row);
  }

  function key() {
    return "chronburg:2026:day15:" + exam + ":v1";
  }

  function initial() {
    return {read: 0, tried: false, complete: false};
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      const total = formats[exam].order.length;
      if (!Number.isInteger(saved?.read) || saved.read < 0 || saved.read > total) return initial();
      return {read: saved.read, tried: saved.tried === true, complete: saved.read === total};
    } catch { return initial(); }
  }

  function state() {
    return demo ?? progress;
  }

  function save(read, tried = false) {
    const next = {read, tried, complete: read === formats[exam].order.length};
    if (demo) {
      demo = next;
      return;
    }
    const latest = load();
    progress = latest.read > read ? latest : next;
    if (latest.read === read) progress.tried ||= latest.tried;
    try { localStorage.setItem(key(), JSON.stringify(progress)); }
    catch { /* Continue the current session when storage is disabled. */ }
  }

  function taskPair() {
    const index = state().read;
    if (!demo) return bank?.exams[exam][index];
    const n = index + 3;
    return {text: "Сколько вершин у многоугольника с " + n + " сторонами?", answer: String(n), answer_type: "number",
      reserve: {text: "Сколько вершин у квадрата?", answer: "4", answer_type: "number"}};
  }

  function acceptBank(payload) {
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day15") return false;
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      (task.image == null || (typeof task.image === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image) && !task.image.includes(".."))) &&
      window.ChronburgAnswers.valid(task);
    for (const [mode, {order}] of Object.entries(formats)) {
      const tasks = payload.exams?.[mode];
      if (!Array.isArray(tasks) || tasks.length !== order.length ||
          !tasks.every(task => validTask(task) && validTask(task.reserve))) return false;
    }
    bank = payload;
    render();
    return true;
  }

  function render() {
    const {read, complete} = state();
    const {title, order} = formats[exam];
    const ready = !!(bank || demo) && !complete;
    const target = ready ? order[read] : -1;
    const finished = order.slice(0, read);
    for (const [index, book] of books.entries()) {
      const isRead = finished.includes(index);
      book.disabled = !ready || isRead;
      book.classList.toggle("is-lit", index === target);
      book.classList.toggle("is-read", isRead);
      if (index === target) book.setAttribute("aria-current", "true");
      else book.removeAttribute("aria-current");
    }
    $("modeCaption").textContent = title + (demo ? " · демонстрация" : "");
    $("countStatus").textContent = read + " из " + order.length + " книг прочитано";
    $("scene").classList.toggle("is-complete", complete);
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Демонстрация завершена. Награда не сохраняется." :
      "Пятнадцатая Искра спасена. «Книга теорем» добавлена на ёлку.";
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    collection.refresh(exam);
  }

  function showTask() {
    const task = reserve ? openedPair.reserve : openedPair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Задание " + (state().read + 1);
    window.ChronburgMath.render($("taskText"), task.text);
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    const type = task.answer_type || "number";
    answer.inputMode = type === "number" ? "decimal" : "text";
    answer.value = "";
    $("symbols").hidden = type !== "interval";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = reserve || !state().tried;
  }

  function openBook(index) {
    if (dialog.open || books[index].disabled || index !== formats[exam].order[state().read]) return;
    openedPair = taskPair();
    if (!openedPair) return;
    reserve = false;
    showTask();
    dialog.showModal();
    answer.focus();
  }

  $("closeTask").addEventListener("click", () => dialog.close());
  $("useReserve").addEventListener("click", () => {
    reserve = true;
    showTask();
    answer.focus();
  });
  $("symbols").addEventListener("click", event => {
    const symbol = event.target.closest("[data-symbol]")?.dataset.symbol;
    if (!symbol) return;
    answer.setRangeText(symbol, answer.selectionStart, answer.selectionEnd, "end");
    answer.focus();
  });
  $("answerForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!dialog.open) return;
    const raw = answer.value.trim();
    if (!raw) {
      $("answerFeedback").textContent = "Введи ответ.";
      return;
    }
    const {read} = state();
    if (!window.ChronburgAnswers.match(raw, reserve ? openedPair.reserve : openedPair)) {
      save(read, true);
      if (state().read !== read) {
        dialog.close();
        render();
        return;
      }
      $("answerFeedback").textContent = "Проверь решение и попробуй снова.";
      $("useReserve").hidden = reserve;
      return;
    }
    save(read + 1);
    dialog.close();
    render();
    (state().complete ? $("rewardMap") : shelves).focus({preventScroll: true});
  });

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      exam = mode;
      progress = load();
      if (demo) demo = initial();
      const url = new URL(location.href);
      url.searchParams.set("exam", exam);
      history.replaceState(null, "", url);
      render();
    });
  }
  $("teacherPanel").hidden = !preview;
  $("toggleDemo").addEventListener("click", () => {
    if (!preview) return;
    demo = demo ? null : initial();
    render();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 15 payload");
      demo = null;
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 15.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted || demo) return;
    const latest = load();
    if (latest.read >= progress.read) progress = latest;
    render();
  });

  render();
  window.ChronburgRelease.attach({
    day: DAY,
    onReady: acceptBank,
    onStatus(message, kind) {
      $("releaseStatus").textContent = message;
      $("releaseStatus").dataset.status = kind;
    }
  });
})();
