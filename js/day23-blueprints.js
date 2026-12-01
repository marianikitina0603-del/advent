"use strict";

(function () {
  const DAY = 23;
  const formats = {oge: "ОГЭ", ege: "ЕГЭ профиль"};
  const blueprints = [
    {name: "Настройка фонарей", checks: ["6 · 7 = 42", "48 : 6 = 8", "24 + 18 = 41", "52 − 17 = 35"],
      error: 2, correction: "24 + 18 = 42"},
    {name: "Датчики на башне", checks: ["12 − 18 = −6", "−4 · (−3) = −12", "−10 + 7 = −3", "18 : (−6) = −3"],
      error: 1, correction: "−4 · (−3) = 12"},
    {name: "Запас света", checks: ["10% от 80 = 8", "25% от 60 = 15", "50% от 14 = 7", "20% от 90 = 16"],
      error: 3, correction: "20% от 90 = 18"},
    {name: "Таймер площади", checks: ["0,5 ч = 25 мин", "2 мин = 120 с", "3,5 мин = 210 с", "1 ч 15 мин = 75 мин"],
      error: 0, correction: "0,5 ч = 30 мин"}
  ];
  const COUNT = blueprints.length;
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const dialog = $("taskDialog");
  const answer = $("answer");
  const checks = [...document.querySelectorAll(".blueprint-check")];
  const next = $("nextBlueprint");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load() ?? initial();
  let demo = null;
  let bank = null;
  let task = null;
  let reserve = false;
  let wrong = -1;
  let reviewed = null;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);

  function key() {
    return "chronburg:2026:day23:" + exam + ":v1";
  }

  function initial() {
    return {solved: 0, selected: false, tried: false, complete: false};
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      if (!Number.isInteger(saved?.solved) || saved.solved < 0 || saved.solved > COUNT) return null;
      const complete = saved.solved === COUNT;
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
    const nextState = {solved, selected, tried, complete: solved === COUNT};
    if (demo) {
      demo = nextState;
      return;
    }
    progress = nextState;
    try { localStorage.setItem(key(), JSON.stringify(progress)); }
    catch { /* Continue the current session when storage is disabled. */ }
  }

  function taskPair(index) {
    if (!demo) return bank?.exams[exam][index];
    const sides = index + 3;
    return {
      text: "Сколько вершин у многоугольника с " + sides + " сторонами?",
      answer: String(sides), answer_type: "number",
      reserve: {text: "Сколько вершин у квадрата?", answer: "4", answer_type: "number"}
    };
  }

  function acceptBank(payload) {
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day23") return false;
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      (task.image == null || (typeof task.image === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image) && !task.image.includes(".."))) &&
      window.ChronburgAnswers.valid(task);
    for (const mode of Object.keys(formats)) {
      const tasks = payload.exams?.[mode];
      if (!Array.isArray(tasks) || tasks.length !== COUNT ||
          !tasks.every(task => validTask(task) && validTask(task.reserve))) return false;
    }
    bank = payload;
    render();
    return true;
  }

  function render() {
    const {solved, selected, complete} = state();
    const fixed = complete || reviewed !== null;
    const blueprint = blueprints[reviewed ?? Math.min(solved, COUNT - 1)];
    const ready = !!(bank || demo) && !fixed;
    $("diagramName").textContent = blueprint.name;
    for (const [index, button] of checks.entries()) {
      const error = index === blueprint.error;
      button.textContent = fixed && error ? blueprint.correction : blueprint.checks[index];
      button.classList.toggle("is-fixed", fixed && error);
      button.classList.toggle("is-error", !fixed && selected && error);
      button.classList.toggle("is-wrong", !fixed && !selected && index === wrong);
      button.disabled = !ready || (selected && !error);
      button.setAttribute("aria-label", !fixed && selected && error ?
        button.textContent + ". Открыть задание." : button.textContent);
    }
    $("checkHelp").hidden = fixed || selected;
    $("repairStatus").textContent = fixed ? "Исправлено. " + blueprint.correction + "." :
      selected ? "Ошибка найдена. Нажми на выделенную запись, чтобы вернуться к заданию." :
      wrong >= 0 ? "Эта запись верна. Проверь остальные." : "";
    next.hidden = reviewed === null || complete;
    const markers = blueprints.map((_, index) => {
      const node = document.createElement("span");
      node.textContent = "◆";
      node.classList.toggle("is-fixed", index < solved);
      return node;
    });
    $("blueprintProgress").replaceChildren(...markers);
    $("story").hidden = complete;
    $("scene").classList.toggle("complete", complete);
    $("countStatus").textContent = "Исправлено " + solved + " из " + COUNT + " чертежей";
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Чертежи исправлены в демонстрации." :
      "Двадцать третья Искра спасена. «Чертёж мастера» добавлен на общую ёлку.";
    $("modeCaption").textContent = formats[exam] + (demo ? " · демонстрация" : "");
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    collection.refresh(exam);
  }

  for (const [index, button] of checks.entries()) {
    button.addEventListener("click", () => {
      const shown = state().solved;
      const current = refreshPlayer();
      if (!(bank || demo) || reviewed !== null || dialog.open || current.complete) return;
      if (shown !== current.solved) {
        resetBoard();
        return;
      }
      if (index !== blueprints[current.solved].error) {
        if (!current.selected) wrong = index;
        render();
        return;
      }
      const pair = taskPair(current.solved);
      if (!pair) return;
      wrong = -1;
      save(current.solved, true, current.tried);
      task = {index: current.solved, pair};
      reserve = false;
      render();
      showTask();
      dialog.showModal();
      answer.focus();
    });
  }

  function resetBoard() {
    wrong = -1;
    reviewed = null;
    render();
  }

  next.addEventListener("click", () => {
    refreshPlayer();
    resetBoard();
    if (!checks[0].disabled) checks[0].focus();
  });

  function showTask() {
    const active = reserve ? task.pair.reserve : task.pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Задание · чертёж " + (task.index + 1);
    window.ChronburgMath.render($("taskText"), active.text, option => { answer.value = String(option); });
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), active.image);
    answer.inputMode = (active.answer_type || "number") === "number" ? "decimal" : "text";
    answer.value = "";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = reserve || !state().tried;
  }

  $("closeTask").addEventListener("click", () => dialog.close());
  $("useReserve").addEventListener("click", () => {
    if (!dialog.open || !state().tried) return;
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
    if (current.solved !== task.index || !current.selected) {
      dialog.close();
      resetBoard();
      return;
    }
    if (!window.ChronburgAnswers.match(raw, reserve ? task.pair.reserve : task.pair)) {
      save(current.solved, true, true);
      $("answerFeedback").textContent = "Проверь решение и попробуй снова.";
      $("useReserve").hidden = reserve;
      return;
    }
    save(current.solved + 1);
    reviewed = current.solved;
    dialog.close();
    render();
    if (state().complete) {
      $("rewardTitle").focus({preventScroll: true});
      $("scene").scrollIntoView({block: "start"});
    } else next.focus({preventScroll: true});
  });

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      exam = mode;
      progress = load() ?? initial();
      if (demo) demo = initial();
      const url = new URL(location.href);
      url.searchParams.set("exam", exam);
      history.replaceState(null, "", url);
      resetBoard();
    });
  }
  $("teacherPanel").hidden = !preview;
  $("toggleDemo").addEventListener("click", () => {
    if (!preview) return;
    demo = demo ? null : initial();
    refreshPlayer();
    resetBoard();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 23 payload");
      if (dialog.open) dialog.close();
      demo = null;
      refreshPlayer();
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      resetBoard();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 23.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted || demo) return;
    refreshPlayer();
    resetBoard();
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
