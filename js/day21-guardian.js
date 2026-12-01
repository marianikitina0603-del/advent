"use strict";

(function () {
  const DAY = 21;
  const formats = {oge: {title: "ОГЭ", count: 4}, ege: {title: "ЕГЭ профиль", count: 5}};
  const signs = [
    {glyph: "❄︎", name: "Снежинка"},
    {glyph: "✦", name: "Звезда"},
    {glyph: "☾", name: "Луна"},
    {glyph: "◆", name: "Ромб"},
    {glyph: "☀︎", name: "Солнце"},
    {glyph: "✚", name: "Крест"}
  ];
  const targets = [2, 5, 1, 4, 3];
  const angle = 360 / signs.length;
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const dialog = $("taskDialog");
  const answer = $("answer");
  const wheel = $("wheel");
  const checkSeal = $("checkSeal");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load() ?? initial();
  let spin = 0;
  let demo = null;
  let bank = null;
  let task = null;
  let reserve = false;
  let missed = false;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);

  for (const [index, sign] of signs.entries()) {
    const theta = index * angle * Math.PI / 180;
    const mark = document.createElement("span");
    mark.className = "guardian-glyph";
    mark.textContent = sign.glyph;
    mark.style.left = 50 + 34 * Math.sin(theta) + "%";
    mark.style.top = 50 - 34 * Math.cos(theta) + "%";
    wheel.append(mark);
  }

  function key() {
    return "chronburg:2026:day21:" + exam + ":v1";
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
    const sides = index + 3;
    return {
      text: "Сколько вершин у многоугольника с " + sides + " сторонами?",
      answer: String(sides), answer_type: "number",
      reserve: {text: "Сколько вершин у квадрата?", answer: "4", answer_type: "number"}
    };
  }

  function acceptBank(payload) {
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day21") return false;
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

  function currentSign() {
    return ((-spin % signs.length) + signs.length) % signs.length;
  }

  function renderWheel() {
    const {solved, selected, complete} = state();
    const target = targets[Math.min(solved, formats[exam].count - 1)];
    if (selected || complete) {
      const offset = currentSign() - target;
      // Preserve the current revolution when restoring a verified sign.
      spin += offset > signs.length / 2 ? offset - signs.length :
        offset < -signs.length / 2 ? offset + signs.length : offset;
    }
    const current = signs[currentSign()];
    const goal = signs[target];
    wheel.style.setProperty("--turn", spin * angle + "deg");
    wheel.parentElement.classList.toggle("is-aligned", selected || complete);
    $("goalGlyph").textContent = goal.glyph;
    $("goalName").textContent = goal.name;
    $("currentGlyph").textContent = current.glyph;
    $("currentName").textContent = current.name;
    $("alignHelp").hidden = selected;
    $("sealStatus").textContent = selected ? "Знаки совпали. Задание можно открыть снова." :
      missed ? "Знаки пока разные. Поверни диск ещё раз." : "";
  }

  function render() {
    const {solved, selected, complete} = state();
    const {title, count} = formats[exam];
    const ready = !!(bank || demo) && !complete;
    $("rotateLeft").disabled = $("rotateRight").disabled = !ready || selected;
    checkSeal.disabled = !ready;
    checkSeal.textContent = selected ? "Открыть задание" : "Проверить знак";
    renderWheel();
    const seals = targets.slice(0, count).map((id, index) => {
      const node = document.createElement("li");
      node.className = "guardian-glyph";
      node.classList.toggle("is-lit", index < solved);
      node.textContent = signs[id].glyph;
      return node;
    });
    $("sealProgress").replaceChildren(...seals);
    $("console").hidden = complete;
    $("story").hidden = complete;
    $("scene").classList.toggle("complete", complete);
    $("countStatus").textContent = "Зажжено " + solved + " из " + count + " печатей";
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Хранитель зажёг огни ворот в демонстрации." :
      "Двадцать первая Искра спасена. «Печать хранителя» добавлена на общую ёлку.";
    $("modeCaption").textContent = title + (demo ? " · демонстрация" : "");
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    collection.refresh(exam);
  }

  function rotate(step) {
    const {selected, complete} = state();
    if (!(bank || demo) || selected || complete) return;
    spin += step;
    missed = false;
    renderWheel();
  }

  $("rotateLeft").addEventListener("click", () => rotate(-1));
  $("rotateRight").addEventListener("click", () => rotate(1));
  checkSeal.addEventListener("click", () => {
    const shown = state().solved;
    const current = refreshPlayer();
    const pair = taskPair(current.solved);
    if (!pair || current.complete || dialog.open || shown !== current.solved) {
      render();
      return;
    }
    if (!current.selected && currentSign() !== targets[current.solved]) {
      missed = true;
      renderWheel();
      return;
    }
    missed = false;
    save(current.solved, true, current.tried);
    task = {index: current.solved, pair};
    reserve = false;
    render();
    showTask();
    dialog.showModal();
    answer.focus();
  });

  function showTask() {
    const active = reserve ? task.pair.reserve : task.pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Задание · печать " + (task.index + 1);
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
      render();
      return;
    }
    if (!window.ChronburgAnswers.match(raw, reserve ? task.pair.reserve : task.pair)) {
      save(current.solved, true, true);
      $("answerFeedback").textContent = "Проверь решение и попробуй снова.";
      $("useReserve").hidden = reserve;
      return;
    }
    save(current.solved + 1);
    dialog.close();
    render();
    if (state().complete) {
      $("rewardTitle").focus({preventScroll: true});
      $("scene").scrollIntoView({block: "start"});
    }
  });

  function resetWheel() {
    spin = 0;
    missed = false;
    render();
  }

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      exam = mode;
      progress = load() ?? initial();
      if (demo) demo = initial();
      const url = new URL(location.href);
      url.searchParams.set("exam", exam);
      history.replaceState(null, "", url);
      resetWheel();
    });
  }
  $("teacherPanel").hidden = !preview;
  $("toggleDemo").addEventListener("click", () => {
    if (!preview) return;
    demo = demo ? null : initial();
    refreshPlayer();
    resetWheel();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 21 payload");
      if (dialog.open) dialog.close();
      demo = null;
      refreshPlayer();
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      resetWheel();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 21.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted || demo) return;
    refreshPlayer();
    resetWheel();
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
