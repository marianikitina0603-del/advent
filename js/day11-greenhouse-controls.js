"use strict";

(function () {
  const DAY = 11;
  const CONTROLS = [
    {name: "Свет", mark: 3, trace: x => 0.9 + 0.78 * x},
    {name: "Тепло", mark: 7, trace: x => 2 + 0.23 * (x - 5) ** 2},
    {name: "Полив", mark: 5, trace: x => 1.2 + 10 / (x + 1.6)},
    {name: "Синхронизация", mark: 8, trace: x => 1.05 + 0.76 * x, second: x => 7.4 - 0.41 * x}
  ];
  const routes = {oge: CONTROLS.slice(0, 3), ege: CONTROLS};
  const names = {oge: "ОГЭ", ege: "ЕГЭ профиль"};
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = loadProgress();
  let demonstration = null;
  let bank = null;
  let reserve = false;
  let stageMessage = "";
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);

  function storageKey() {
    return "chronburg:2026:day11:" + exam + ":v1";
  }

  function startProgress() {
    return {solved: 0, cursor: 0, errors: [], complete: false};
  }

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey()));
      if (!saved || !Number.isInteger(saved.solved) || saved.solved < 0 ||
          saved.solved > routes[exam].length) return startProgress();
      return {
        solved: saved.solved,
        cursor: Number.isInteger(saved.cursor) && saved.cursor >= 0 && saved.cursor <= 10 ? saved.cursor : 0,
        errors: Array.isArray(saved.errors) ? saved.errors.filter(stage => Number.isInteger(stage) && stage >= 0 && stage < routes[exam].length) : [],
        complete: saved.solved === routes[exam].length
      };
    } catch {
      return startProgress();
    }
  }

  function state() {
    return demonstration ?? progress;
  }

  function save() {
    if (!demonstration) localStorage.setItem(storageKey(), JSON.stringify(progress));
  }

  function track() {
    return routes[exam];
  }

  function activeStage() {
    return track()[Math.min(state().solved, track().length - 1)];
  }

  function validate(payload) {
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day11") return false;
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image ?? "") && !task.image.includes("..") &&
      window.ChronburgAnswers.valid(task);
    return Object.entries(routes).every(([mode, stages]) => {
      const tasks = payload.exams?.[mode];
      return Array.isArray(tasks) && tasks.length === stages.length &&
        tasks.every(task => validTask(task) && validTask(task.reserve));
    });
  }

  function accept(payload) {
    if (!validate(payload)) return false;
    bank = payload;
    render();
    return true;
  }

  function demoTask(stage) {
    const number = stage + 2;
    return {
      text: "Вычисли $" + number + "+1$.", answer: String(number + 1), answer_type: "number",
      reserve: {text: "Вычисли $" + number + "+2$.", answer: String(number + 2), answer_type: "number"}
    };
  }

  function taskPair() {
    return demonstration ? demoTask(state().solved) : bank?.exams[exam][state().solved];
  }

  function ready() {
    return !!(demonstration || bank);
  }

  function mapURL() {
    return "index.html?exam=" + exam + (preview ? "&preview=1" : "");
  }

  function drawPlot(stage, cursor) {
    const canvas = $("plot");
    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    const pad = 20;
    const floor = height - 27;
    const x = value => pad + (width - 2 * pad) * value / 10;
    const y = value => floor - (floor - 12) * value / 10;
    function line(x1, y1, x2, y2, color, thick = 1) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineWidth = thick;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    function curve(fn, color) {
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const value = i / 10;
        const py = y(fn(value));
        if (i === 0) ctx.moveTo(x(value), py);
        else ctx.lineTo(x(value), py);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.clearRect(0, 0, width, height);
    ctx.font = "14px system-ui,sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#b7d7d0";
    for (let i = 0; i <= 10; i++) {
      line(x(i), 12, x(i), floor, "#35545a");
      ctx.fillText(String(i), x(i), height - 7);
    }
    for (let i = 0; i <= 10; i += 2) line(x(0), y(i), x(10), y(i), "#35545a");
    curve(stage.trace, "#90e2cc");
    if (stage.second) curve(stage.second, "#a9a6f0");
    const mx = x(stage.mark);
    const my = y(stage.trace(stage.mark));
    ctx.fillStyle = "#d8ad57";
    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = "#fff1ba";
    ctx.arc(mx, my, 5, 0, 2 * Math.PI);
    ctx.fill();
    if (cursor !== stage.mark) line(x(cursor), 12, x(cursor), floor, "#f3f7f0", 2);
    else line(mx, 12, mx, floor, "#99eccd", 2);
  }

  function render() {
    const current = state();
    const stages = track();
    const stage = activeStage();
    const aligned = current.cursor === stage.mark;
    const waiting = !ready();
    const done = current.complete;
    $("scene").dataset.complete = String(done);
    $("sceneStatus").textContent = done ? "Оранжерея на автоматике" : "Оранжерея на ручном управлении";
    $("countStatus").textContent = current.solved + " из " + stages.length + " контуров";
    $("modeCaption").textContent = names[exam] + (demonstration ? " · демонстрация" : "");
    $("stageTitle").textContent = done ? "Все контуры настроены" : stage.name;
    $("cursor").disabled = waiting || done || aligned;
    $("cursor").value = done ? stage.mark : current.cursor;
    $("cursorValue").textContent = $("cursor").value;
    $("calibrationHelp").textContent = done ? "Пульт поддерживает работу оранжереи." :
      aligned ? "Курсор на светящейся метке. Контур готов к запуску." :
      "Совмести курсор со светящейся меткой. Положение метки — " + stage.mark + ".";
    $("stageFeedback").textContent = stageMessage;
    $("openTask").disabled = waiting || done || !aligned;
    $("openTask").hidden = done;
    $("reward").hidden = !done;
    $("rewardText").textContent = demonstration ? "Демонстрация завершена. Награда не сохраняется." :
      "Одиннадцатая Искра спасена. «Зелёный самописец» добавлен в коллекцию.";
    $("mapLink").href = mapURL();
    $("rewardMap").href = mapURL();
    $("toggleDemo").setAttribute("aria-pressed", String(!!demonstration));
    $("toggleDemo").textContent = demonstration ? "Выключить демонстрацию" : "Включить демонстрацию";
    for (const mode of Object.keys(routes)) $(mode).setAttribute("aria-pressed", String(mode === exam));
    $("stageLamps").replaceChildren();
    $("stageList").replaceChildren();
    stages.forEach(({name}, i) => {
      const item = document.createElement("li");
      const lamp = document.createElement("span");
      item.textContent = name;
      if (i < current.solved) {
        item.dataset.done = "";
        item.textContent += " ✓";
        lamp.className = "done";
      } else if (i === current.solved) {
        item.setAttribute("aria-current", "step");
        lamp.className = "current";
      }
      $("stageList").append(item);
      $("stageLamps").append(lamp);
    });
    drawPlot(stage, Number($("cursor").value));
    collection.refresh(exam);
  }

  function showTask() {
    const pair = taskPair();
    const task = reserve ? pair.reserve : pair;
    $("taskTitle").textContent = demonstration ? "Демонстрационное задание" :
      reserve ? "Резервное задание" : "Задание · " + activeStage().name;
    window.ChronburgMath.render($("taskText"), task.text);
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    $("answer").value = "";
    $("answer").inputMode = task.answer_type === "digits" ? "numeric" : "text";
    $("answer").placeholder = task.answer_type === "digits" ? "Цифры подряд" : "Введи ответ";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = reserve || !state().errors.includes(state().solved);
  }

  function openTask() {
    if (!taskPair() || $("openTask").disabled) return;
    reserve = false;
    showTask();
    $("taskDialog").showModal();
    $("answer").focus();
  }

  $("cursor").addEventListener("input", () => {
    state().cursor = Number($("cursor").value);
    stageMessage = "";
    save();
    render();
    if ($("cursor").disabled) $("openTask").focus({preventScroll: true});
  });
  $("openTask").addEventListener("click", openTask);
  $("closeTask").addEventListener("click", () => $("taskDialog").close());
  $("useReserve").addEventListener("click", () => {
    reserve = true;
    showTask();
    $("answer").focus();
  });
  $("answerForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!$("taskDialog").open) return;
    const answer = $("answer").value.trim();
    if (!answer) {
      $("answerFeedback").textContent = "Введи ответ.";
      return;
    }
    const pair = taskPair();
    const task = reserve ? pair.reserve : pair;
    const current = state();
    if (!window.ChronburgAnswers.match(answer, task)) {
      if (!current.errors.includes(current.solved)) current.errors.push(current.solved);
      save();
      $("answerFeedback").textContent = "Проверь ответ и попробуй ещё раз.";
      $("useReserve").hidden = reserve;
      return;
    }
    stageMessage = activeStage().name + " · контур запущен.";
    current.solved++;
    current.cursor = 0;
    current.complete = current.solved === track().length;
    save();
    $("taskDialog").close();
    render();
    (current.complete ? $("rewardMap") : $("cursor")).focus({preventScroll: true});
  });

  for (const mode of Object.keys(routes)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      if ($("taskDialog").open) $("taskDialog").close();
      exam = mode;
      progress = loadProgress();
      if (demonstration) demonstration = startProgress();
      stageMessage = "";
      const next = new URL(location.href);
      next.searchParams.set("exam", mode);
      history.replaceState(null, "", next);
      render();
    });
  }
  $("teacherPanel").hidden = !preview;
  $("toggleDemo").addEventListener("click", () => {
    if (!preview) return;
    demonstration = demonstration ? null : startProgress();
    stageMessage = "";
    render();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file || !preview) return;
    try {
      if (!accept(JSON.parse(await file.text()))) throw new Error("Invalid day 11 payload");
      demonstration = null;
      stageMessage = "";
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 11.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", () => {
    if (!demonstration) progress = loadProgress();
    render();
  });

  render();
  window.ChronburgRelease.attach({
    day: DAY,
    onReady: accept,
    onStatus(message, kind) {
      $("releaseStatus").textContent = message;
      $("releaseStatus").dataset.status = kind;
    }
  });
})();
