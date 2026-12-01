"use strict";

(function () {
  const DAY = 19;
  const formats = {oge: {title: "ОГЭ", count: 3}, ege: {title: "ЕГЭ профиль", count: 4}};
  const scenes = [
    {name: "Сани", feature: "Передняя часть саней", left: true, lightLeft: true,
      file: "assets/locations/day19_sleigh.webp", choices: ["partial", "mirror", "original"]},
    {name: "Варежка", feature: "Большой палец", left: true, lightLeft: false,
      file: "assets/locations/day19_mitten.webp", choices: ["original", "partial", "mirror"]},
    {name: "Лошадка", feature: "Голова лошадки", left: true, lightLeft: false,
      file: "assets/locations/day19_horse.webp", choices: ["mirror", "original", "partial"]},
    {name: "Новогодний носок", feature: "Мысок", left: true, lightLeft: true,
      file: "assets/locations/day19_stocking.webp", choices: ["partial", "mirror", "original"]}
  ];
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const dialog = $("taskDialog");
  const input = $("answer");
  const stage = $("mirrorStage");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load() ?? initial();
  let demo = null;
  let bank = null;
  let pending = null;
  let reserve = false;
  let wrong = -1;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);
  const example = panel($("example"), "Образец");
  const choices = Array.from({length: 3}, (_, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mirror-choice";
    button.addEventListener("click", () => choose(index));
    $("choices").append(button);
    return panel(button, String(index + 1));
  });

  function panel(element, label) {
    const glass = document.createElement("span");
    glass.className = "mirror-glass";
    const picture = document.createElement("span");
    picture.className = "mirror-picture";
    const img = new Image();
    img.alt = "";
    img.draggable = false;
    const spark = document.createElement("span");
    spark.className = "mirror-spark";
    spark.textContent = "✦";
    spark.setAttribute("aria-hidden", "true");
    const caption = document.createElement("span");
    caption.textContent = label;
    caption.setAttribute("aria-hidden", "true");
    picture.append(img, spark);
    glass.append(picture);
    element.append(glass, caption);
    return {element, picture, img};
  }

  function paint(card, scene, kind, label) {
    const flipToy = kind !== "original";
    const flipLight = kind === "mirror";
    if (card.img.getAttribute("src") !== scene.file) card.img.src = scene.file;
    card.img.classList.toggle("is-reversed", flipToy);
    const left = scene.left !== flipToy;
    const lightLeft = scene.lightLeft !== flipLight;
    card.picture.style.setProperty("--spark-x", lightLeft ? "24%" : "76%");
    card.element.setAttribute("aria-label", label + ". " + scene.name + ". " + scene.feature + (left ? " слева" : " справа") +
      ", огонёк " + (lightLeft ? "слева" : "справа") + ".");
  }

  function key() {
    return "chronburg:2026:day19:" + exam + ":v1";
  }

  function initial() {
    return {solved: 0, selected: false, tried: false, complete: false};
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      const count = formats[exam].count;
      if (!Number.isInteger(saved?.solved) || saved.solved < 0 || saved.solved > count) return null;
      const complete = saved.solved === count;
      const selected = !complete && saved.selected === true;
      return {solved: saved.solved, selected, tried: selected && saved.tried === true, complete};
    } catch { return null; }
  }

  function state() {
    return demo ?? progress;
  }

  function refreshPlayer() {
    if (!demo) progress = load() ?? progress;
    return state();
  }

  function save(solved, selected = false, tried = false) {
    const next = {solved, selected, tried, complete: solved === formats[exam].count};
    if (demo) {
      demo = next;
      return;
    }
    progress = next;
    try { localStorage.setItem(key(), JSON.stringify(progress)); }
    catch { /* Continue the current session when storage is disabled. */ }
  }

  function taskPair(index) {
    if (!demo) return bank?.exams[exam][index];
    const n = index + 3;
    return {text: "Сколько вершин у многоугольника с " + n + " сторонами?", answer: String(n), answer_type: "number",
      reserve: {text: "Сколько вершин у квадрата?", answer: "4", answer_type: "number"}};
  }

  function acceptBank(payload) {
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day19") return false;
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      (task.image == null || (typeof task.image === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image) && !task.image.includes(".."))) &&
      window.ChronburgAnswers.valid(task);
    for (const [mode, {count}] of Object.entries(formats)) {
      const tasks = payload.exams?.[mode];
      if (!Array.isArray(tasks) || tasks.length !== count ||
          !tasks.every(task => validTask(task) && validTask(task.reserve))) return false;
    }
    bank = payload;
    render();
    return true;
  }

  function render() {
    const {solved, selected, complete} = state();
    const {title, count} = formats[exam];
    const ready = !!(bank || demo) && !complete;
    const scene = scenes[Math.min(solved, count - 1)];
    paint(example, scene, "original", "Образец");
    for (const [index, choice] of choices.entries()) {
      const kind = scene.choices[index];
      const correct = kind === "mirror";
      paint(choice, scene, kind, "Зеркало " + (index + 1));
      choice.element.disabled = !ready || (selected && !correct);
      choice.element.classList.toggle("is-wrong", index === wrong);
      choice.element.classList.toggle("is-lit", correct && (selected || complete));
    }
    $("mirrorHelp").hidden = complete || selected;
    $("mirrorStatus").textContent = complete ? "Все новогодние зеркала сияют." :
      selected ? "Отражение найдено. Нажми на подсвеченное зеркало, чтобы вернуться к заданию." :
      wrong >= 0 ? "Попробуй другое зеркало. Сравни положение игрушки и огонька." : "";
    $("modeCaption").textContent = title + (demo ? " · демонстрация" : "");
    $("countStatus").textContent = solved + " из " + count + " зеркал зажжено";
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Демонстрация завершена. Награда не сохраняется." :
      "Девятнадцатая Искра спасена. «Зеркальный медальон» добавлен на общую ёлку.";
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    collection.refresh(exam);
  }

  function choose(index) {
    const displayed = state().solved;
    const current = refreshPlayer();
    if (!(bank || demo) || dialog.open || current.complete) return;
    if (displayed !== current.solved) {
      wrong = -1;
      render();
      return;
    }
    if (scenes[current.solved].choices[index] !== "mirror") {
      if (!current.selected) wrong = index;
      render();
      return;
    }
    const pair = taskPair(current.solved);
    if (!pair) return;
    wrong = -1;
    save(current.solved, true, current.tried);
    pending = {index: current.solved, pair};
    reserve = false;
    render();
    showTask();
    dialog.showModal();
    input.focus();
  }

  function showTask() {
    const task = reserve ? pending.pair.reserve : pending.pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Задание · зеркало " + (pending.index + 1);
    window.ChronburgMath.render($("taskText"), task.text, option => { input.value = String(option); });
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    input.inputMode = (task.answer_type || "number") === "number" ? "decimal" : "numeric";
    input.value = "";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = reserve || !state().tried;
  }

  $("closeTask").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (state().complete) $("rewardMap").focus({preventScroll: true});
    else if (!state().selected) stage.focus({preventScroll: true});
  });
  $("useReserve").addEventListener("click", () => {
    reserve = true;
    showTask();
    input.focus();
  });
  $("answerForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!dialog.open) return;
    const raw = input.value.trim();
    if (!raw) {
      $("answerFeedback").textContent = "Введи ответ.";
      return;
    }
    const current = refreshPlayer();
    if (current.solved !== pending.index || !current.selected) {
      dialog.close();
      render();
      return;
    }
    if (!window.ChronburgAnswers.match(raw, reserve ? pending.pair.reserve : pending.pair)) {
      save(current.solved, true, true);
      $("answerFeedback").textContent = "Проверь решение и попробуй снова.";
      $("useReserve").hidden = reserve;
      return;
    }
    save(current.solved + 1);
    dialog.close();
    render();
  });

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      exam = mode;
      progress = load() ?? initial();
      if (demo) demo = initial();
      wrong = -1;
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
    wrong = -1;
    render();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 19 payload");
      demo = null;
      wrong = -1;
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 19.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted || demo) return;
    refreshPlayer();
    wrong = -1;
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
