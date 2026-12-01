"use strict";

(function () {
  const DAY = 17;
  const formats = {oge: "ОГЭ", ege: "ЕГЭ профиль"};
  // The seam follows the edge of each missing part in percentages of the artwork.
  const toys = [
    {name: "Щелкунчик", part: "Корона", file: "assets/locations/day17_nutcracker.webp", ratio: 248 / 607,
      seam: [[0,19],[15,19],[31,17.4],[54,17.4],[77,17.4],[88,19],[100,19]]},
    {name: "Паровозик", part: "Труба", file: "assets/locations/day17_train.webp", ratio: 594 / 433,
      seam: [[14,33],[20,33],[22,36],[34,36],[35,33],[41,33]]},
    {name: "Снеговик", part: "Колпак", file: "assets/locations/day17_snowman.webp", ratio: 330 / 609,
      seam: [[0,46],[9,46],[14,42],[19,38],[27,35],[39,34],[58,34],[70,35],[79,38],[90,44],[100,46]]},
    {name: "Колокольчик", part: "Бант с петелькой", file: "assets/locations/day17_bell.webp", ratio: 542 / 564,
      seam: [[0,52],[14,50],[16,61],[26,61],[32,50],[37,38],[44,30],[54,30],[61,34],[68,47],[77,62],[86,62],[88,50],[100,50]]}
  ];
  const TOTAL = toys.length;
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const model = $("toyModel");
  const body = $("toyBody");
  const missing = $("toyMissing");
  const tray = $("parts");
  const dialog = $("taskDialog");
  const answer = $("answer");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let player = load() ?? initial();
  let demo = null;
  let bank = null;
  let opened = null;
  let reserve = false;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);
  const clips = toys.map(({seam}) => {
    const left = seam[0][0];
    const right = seam[seam.length - 1][0];
    const bottom = Math.max(...seam.map(([, y]) => y));
    const outline = points => "polygon(" + points.map(([x, y]) => `${x}% ${y}%`).join(",") + ")";
    return {
      body: outline([[0,0],[left,0],...seam,[right,0],[100,0],[100,100],[0,100]]),
      part: outline([[right,0],[left,0],...seam]), left, width: right - left, height: bottom
    };
  });
  const trayOrder = [2, 0, 3, 1];
  const parts = toys.map((toy, index) => {
    const button = document.createElement("button");
    button.className = "repair-part";
    button.type = "button";
    const art = document.createElement("span");
    art.className = "repair-part-art";
    const clip = clips[index];
    art.style.aspectRatio = String(toy.ratio * clip.width / clip.height);
    const img = new Image();
    img.src = toy.file;
    img.alt = "";
    img.draggable = false;
    img.style.width = 10000 / clip.width + "%";
    img.style.height = 10000 / clip.height + "%";
    img.style.left = -100 * clip.left / clip.width + "%";
    img.style.clipPath = clip.part;
    art.append(img);
    const caption = document.createElement("span");
    caption.textContent = toy.part;
    button.append(art, caption);
    button.addEventListener("click", () => repair(index));
    return button;
  });
  tray.append(...trayOrder.map(index => parts[index]));

  function key() {
    return "chronburg:2026:day17:" + exam + ":v1";
  }

  function initial() {
    return {repaired: 0, phase: "question", tried: false, complete: false};
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      if (!Number.isInteger(saved?.repaired) || saved.repaired < 0 || saved.repaired > TOTAL) return null;
      const complete = saved.repaired === TOTAL;
      const phase = complete || (saved.repaired > 0 && saved.phase === "fixed") ? "fixed" :
        saved.phase === "part" ? "part" : "question";
      return {repaired: saved.repaired, phase, tried: phase === "question" && saved.tried === true, complete};
    } catch { return null; }
  }

  function state() {
    return demo ?? player;
  }

  function refreshPlayer() {
    if (!demo) player = load() ?? player;
    return state();
  }

  function save(repaired, phase, tried = false) {
    const next = {repaired, phase, tried, complete: repaired === TOTAL};
    if (demo) {
      demo = next;
      return;
    }
    player = next;
    try { localStorage.setItem(key(), JSON.stringify(player)); }
    catch { /* Continue the current session when storage is disabled. */ }
  }

  function taskPair(index) {
    if (!demo) return bank?.exams[exam][index];
    const n = index + 3;
    return {text: "Сколько вершин у многоугольника с " + n + " сторонами?", answer: String(n), answer_type: "number",
      reserve: {text: "Сколько вершин у квадрата?", answer: "4", answer_type: "number"}};
  }

  function acceptBank(payload) {
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day17") return false;
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      (task.image == null || (typeof task.image === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image) && !task.image.includes(".."))) &&
      window.ChronburgAnswers.valid(task);
    for (const mode of Object.keys(formats)) {
      const tasks = payload.exams?.[mode];
      if (!Array.isArray(tasks) || tasks.length !== TOTAL ||
          !tasks.every(task => validTask(task) && validTask(task.reserve))) return false;
    }
    bank = payload;
    render();
    return true;
  }

  function notice(message) {
    $("repairStatus").textContent = message;
  }

  function render() {
    const {repaired, phase, complete} = state();
    const ready = !!(bank || demo) && !complete;
    const fixed = phase === "fixed";
    const index = fixed ? repaired - 1 : repaired;
    const toy = toys[index];
    if (body.getAttribute("src") !== toy.file) {
      body.src = missing.src = toy.file;
      model.style.aspectRatio = String(toy.ratio);
      missing.style.clipPath = clips[index].part;
    }
    body.style.clipPath = fixed ? "none" : clips[index].body;
    missing.hidden = fixed;
    model.classList.toggle("is-ready", phase === "part");
    model.classList.toggle("is-fixed", fixed);
    model.setAttribute("aria-label", toy.name + (fixed ? " · починено" : " · отсутствует деталь"));
    $("toyTitle").textContent = toy.name;
    $("countStatus").textContent = repaired + " из " + TOTAL + " игрушек починено";
    for (const [partIndex, part] of parts.entries()) {
      part.disabled = !ready || phase !== "part" || partIndex < repaired;
      part.classList.toggle("is-used", partIndex < repaired);
    }
    notice(complete ? "Мастерская готова к Новому году." : fixed ? "Игрушка починена. Можно взять следующую." :
      phase === "part" ? "Выбери недостающую деталь на лотке." :
      ready ? "Реши задачу, чтобы получить доступ к деталям." : "Дождись публикации заданий.");
    $("modeCaption").textContent = formats[exam] + (demo ? " · демонстрация" : "");
    $("openTask").hidden = phase !== "question";
    $("openTask").disabled = !ready || phase !== "question";
    $("nextToy").hidden = !fixed || complete;
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Демонстрация завершена. Награда не сохраняется." :
      "Семнадцатая Искра спасена. «Щелкунчик» добавлен на общую ёлку.";
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    collection.refresh(exam);
  }

  function repair(index) {
    const current = refreshPlayer();
    if (!(bank || demo) || current.complete || current.phase !== "part" || index < current.repaired) {
      render();
      return;
    }
    if (index !== current.repaired) {
      notice("Эта деталь не подходит. Попробуй другую.");
      return;
    }
    save(current.repaired + 1, "fixed");
    render();
    (state().complete ? $("rewardMap") : $("nextToy")).focus({preventScroll: true});
  }

  $("nextToy").addEventListener("click", () => {
    const current = refreshPlayer();
    if (current.phase !== "fixed" || current.complete) {
      render();
      return;
    }
    save(current.repaired, "question");
    render();
    $("openTask").focus({preventScroll: true});
  });

  function showTask() {
    const task = reserve ? opened.pair.reserve : opened.pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Задание · " + toys[opened.index].name;
    window.ChronburgMath.render($("taskText"), task.text);
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    answer.inputMode = (task.answer_type || "number") === "number" ? "decimal" : "text";
    answer.value = "";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = reserve || !state().tried;
  }

  $("openTask").addEventListener("click", () => {
    if (dialog.open || $("openTask").disabled) return;
    const current = refreshPlayer();
    if (current.phase !== "question" || current.complete) {
      render();
      return;
    }
    const pair = taskPair(current.repaired);
    if (!pair) return;
    opened = {index: current.repaired, pair};
    reserve = false;
    showTask();
    dialog.showModal();
    answer.focus();
  });
  $("closeTask").addEventListener("click", () => dialog.close());
  $("useReserve").addEventListener("click", () => {
    reserve = true;
    showTask();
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
    const current = refreshPlayer();
    if (current.phase !== "question" || current.repaired !== opened.index) {
      dialog.close();
      render();
      return;
    }
    if (!window.ChronburgAnswers.match(raw, reserve ? opened.pair.reserve : opened.pair)) {
      save(current.repaired, "question", true);
      $("answerFeedback").textContent = "Проверь решение и попробуй снова.";
      $("useReserve").hidden = reserve;
      return;
    }
    save(current.repaired, "part");
    dialog.close();
    render();
    tray.focus({preventScroll: true});
  });

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      exam = mode;
      player = load() ?? initial();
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
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 17 payload");
      demo = null;
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 17.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted || demo) return;
    refreshPlayer();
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
