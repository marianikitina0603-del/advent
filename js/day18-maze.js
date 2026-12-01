"use strict";

(function () {
  const DAY = 18;
  const formats = {oge: {title: "ОГЭ", count: 3}, ege: {title: "ЕГЭ профиль", count: 4}};
  const map = [
    "#############",
    "#.1.#.....#E#",
    "#.#.###3#.#.#",
    "#.#...#.#.4.#",
    "#.###2#.###.#",
    "#S#.....#...#",
    "#############"
  ];
  const columns = map[0].length;
  const tiles = map.join("");
  const START = tiles.indexOf("S");
  const EXIT = tiles.indexOf("E");
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const board = $("mazeBoard");
  const directionPanel = $("mazeDirections");
  const directions = Array.from(directionPanel.querySelectorAll("button"));
  const pawn = $("mazePlayer");
  const dialog = $("taskDialog");
  const answer = $("answer");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let player = load() ?? initial();
  let demo = null;
  let bank = null;
  let pending = null;
  let reserve = false;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);
  const cells = Array.from(tiles, (tile, position) => {
    if (tile === "#") {
      const wall = document.createElement("span");
      wall.className = "maze-wall";
      wall.setAttribute("aria-hidden", "true");
      $("mazeGrid").append(wall);
      return null;
    }
    const cell = document.createElement("button");
    cell.className = "maze-path";
    cell.type = "button";
    cell.tabIndex = -1;
    const mark = document.createElement("span");
    mark.setAttribute("aria-hidden", "true");
    cell.append(mark);
    cell.addEventListener("click", () => stepTo(position));
    $("mazeGrid").append(cell);
    return {cell, mark};
  });

  function key() {
    return "chronburg:2026:day18:" + exam + ":v1";
  }

  function initial() {
    return {position: START, opened: 0, tried: false, complete: false};
  }

  function gateAt(position) {
    const gate = Number(tiles[position]);
    return gate > 0 && gate <= formats[exam].count ? gate : 0;
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      const count = formats[exam].count;
      if (!Number.isInteger(saved?.opened) || saved.opened < 0 || saved.opened > count ||
          !Number.isInteger(saved.position) || !tiles[saved.position] || tiles[saved.position] === "#" ||
          gateAt(saved.position) > saved.opened) return null;
      const complete = saved.position === EXIT && saved.opened === count;
      if (saved.position === EXIT && !complete) return null;
      return {position: saved.position, opened: saved.opened, tried: saved.tried === true, complete};
    } catch { return null; }
  }

  function state() {
    return demo ?? player;
  }

  function refreshPlayer() {
    if (!demo) player = load() ?? player;
    return state();
  }

  function save(position, opened, tried = false) {
    const next = {position, opened, tried, complete: position === EXIT && opened === formats[exam].count};
    if (demo) {
      demo = next;
      return;
    }
    player = next;
    try { localStorage.setItem(key(), JSON.stringify(player)); }
    catch { /* Continue the current session when storage is disabled. */ }
  }

  function neighbor(a, b) {
    return Math.abs(a % columns - b % columns) + Math.abs(Math.floor(a / columns) - Math.floor(b / columns)) === 1;
  }

  function taskPair(index) {
    if (!demo) return bank?.exams[exam][index];
    const n = index + 3;
    return {text: "Сколько вершин у многоугольника с " + n + " сторонами?", answer: String(n), answer_type: "number",
      reserve: {text: "Сколько вершин у квадрата?", answer: "4", answer_type: "number"}};
  }

  function acceptBank(payload) {
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day18") return false;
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

  function notice(message) {
    $("mazeStatus").textContent = message;
  }

  function render() {
    const {position, opened, complete} = state();
    const {title, count} = formats[exam];
    const ready = !!(bank || demo) && !complete;
    for (const [index, item] of cells.entries()) {
      if (!item) continue;
      const {cell, mark} = item;
      const gate = gateAt(index);
      const locked = gate > opened;
      const start = index === START;
      const exit = index === EXIT;
      const adjacent = neighbor(index, position);
      cell.disabled = !ready;
      cell.classList.toggle("is-neighbor", adjacent);
      cell.classList.toggle("is-locked", locked);
      cell.classList.toggle("is-open", !!gate && !locked);
      cell.classList.toggle("is-start", start);
      cell.classList.toggle("is-exit", exit);
      const label = gate ? "Ворота " + gate + (locked ? " · закрыты" : " · открыты") : start ? "Вход" : exit ? "Выход" : "Дорожка";
      cell.setAttribute("aria-label", label);
      if (index === position) cell.setAttribute("aria-current", "location");
      else cell.removeAttribute("aria-current");
      mark.textContent = locked ? String(gate) : gate ? "✓" : exit ? "★" : start ? "↗" : "";
    }
    const x = position % columns;
    const y = Math.floor(position / columns);
    pawn.style.transform = `translate(${x * 100}%,${y * 100}%)`;
    $("mazePosition").textContent = complete ? "Огонёк у выхода." :
      "Огонёк на дорожке. Столбец " + (x + 1) + ", ряд " + (y + 1) + ".";
    for (const button of directions) button.disabled = !ready;
    $("mazeHelp").hidden = complete;
    $("modeCaption").textContent = title + (demo ? " · демонстрация" : "");
    $("countStatus").textContent = opened + " из " + count + " ворот открыто";
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Демонстрация завершена. Награда не сохраняется." :
      "Восемнадцатая Искра спасена. «Снежный лабиринт» добавлен на общую ёлку.";
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    collection.refresh(exam);
  }

  function stepTo(position) {
    const current = refreshPlayer();
    if (!(bank || demo) || current.complete || dialog.open || position === current.position) return;
    if (!tiles[position] || tiles[position] === "#") {
      notice("Здесь еловая изгородь. Попробуй другое направление.");
      return;
    }
    if (!neighbor(position, current.position)) {
      notice("Огонёк может перейти только на соседнюю клетку.");
      return;
    }
    const gate = gateAt(position);
    if (gate > current.opened) {
      if (gate === current.opened + 1) openGate(position, gate);
      return;
    }
    if (position === EXIT && current.opened !== formats[exam].count) return;
    save(position, current.opened, current.tried);
    notice(state().complete ? "Огонёк добрался до выхода." : "");
    render();
    if (state().complete) $("rewardMap").focus({preventScroll: true});
  }

  function direction(dx, dy) {
    const {position} = refreshPlayer();
    const x = position % columns + dx;
    const y = Math.floor(position / columns) + dy;
    if (x < 0 || x >= columns || y < 0 || y >= map.length) return;
    stepTo(y * columns + x);
  }

  for (const button of directions) button.addEventListener("click", () => direction(Number(button.dataset.dx), Number(button.dataset.dy)));
  const arrowKeys = {ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0]};
  for (const control of [board, directionPanel]) control.addEventListener("keydown", event => {
    const vector = arrowKeys[event.key];
    if (!vector || !(bank || demo) || state().complete) return;
    event.preventDefault();
    direction(...vector);
  });

  function showTask() {
    const task = reserve ? pending.pair.reserve : pending.pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Ворота " + pending.gate;
    window.ChronburgMath.render($("taskText"), task.text);
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    const type = task.answer_type || "number";
    const symbols = {number: "−", number_set: "−;", radical_set: "−;√", interval: "−;∞∪"};
    for (const button of $("symbols").querySelectorAll("[data-symbol]")) {
      button.hidden = !(symbols[type] || "").includes(button.dataset.symbol);
    }
    answer.inputMode = type === "number" ? "decimal" : "text";
    answer.value = "";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = reserve || !state().tried;
  }

  function openGate(position, gate) {
    const pair = taskPair(gate - 1);
    if (!pair) return;
    pending = {position, gate, pair};
    reserve = false;
    showTask();
    dialog.showModal();
    answer.focus();
  }

  $("closeTask").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { if (!state().complete) board.focus({preventScroll: true}); });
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
    const current = refreshPlayer();
    if (current.opened !== pending.gate - 1 || !neighbor(current.position, pending.position)) {
      dialog.close();
      render();
      return;
    }
    if (!window.ChronburgAnswers.match(raw, reserve ? pending.pair.reserve : pending.pair)) {
      save(current.position, current.opened, true);
      $("answerFeedback").textContent = "Проверь решение и попробуй снова.";
      $("useReserve").hidden = reserve;
      return;
    }
    save(pending.position, pending.gate);
    dialog.close();
    notice(state().opened === formats[exam].count ? "Все ворота открыты. Веди огонёк к звезде у выхода." : "Ворота открыты.");
    render();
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
      notice("");
      render();
    });
  }
  $("teacherPanel").hidden = !preview;
  $("toggleDemo").addEventListener("click", () => {
    if (!preview) return;
    demo = demo ? null : initial();
    notice("");
    render();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 18 payload");
      demo = null;
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      notice("");
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 18.";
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
