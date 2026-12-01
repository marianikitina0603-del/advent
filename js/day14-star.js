"use strict";

(function () {
  const DAY = 14;
  const formats = {oge: {title: "ОГЭ", count: 3}, ege: {title: "ЕГЭ профиль", count: 4}};
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const board = $("starBoard");
  const dialog = $("taskDialog");
  const answer = $("answer");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load();
  let demo = null;
  let bank = null;
  let pair = null;
  let reserve = false;
  let selected = false;
  let drag = null;
  let pieces = [];
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);

  // Matching jagged edges share the same points across both exam layouts.
  const north = [[50, 0], [47, 19], [54, 29], [48, 41], [50, 50]];
  const east = [[50, 50], [62, 46], [75, 53], [88, 47], [100, 50]];
  const south = [[50, 50], [47, 63], [54, 73], [48, 87], [50, 100]];
  const west = [[0, 50], [18, 54], [27, 49], [42, 54], [50, 50]];
  const leftTop = {name: "Верхний левый осколок", mark: [31, 31], points: [[0, 0], ...north, ...west.slice(0, -1).reverse()]};
  const rightTop = {name: "Верхний правый осколок", mark: [69, 31], points: [...north, ...east.slice(1), [100, 0]]};
  const rightBottom = {name: "Нижний правый осколок", mark: [69, 69], points: [...east, [100, 100], ...south.slice(1).reverse()]};
  const leftBottom = {name: "Нижний левый осколок", mark: [31, 69], points: [...west, ...south.slice(1), [0, 100]]};
  const bottom = {name: "Нижний осколок", mark: [50, 75], points: [...west, ...east.slice(1), [100, 100], [0, 100]]};

  function key() {
    return "chronburg:2026:day14:" + exam + ":v1";
  }

  function initial() {
    return {step: 0, tried: false, complete: false};
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      const last = 2 * formats[exam].count;
      if (!Number.isInteger(saved?.step) || saved.step < 0 || saved.step > last) return initial();
      return {step: saved.step, tried: saved.tried === true, complete: saved.step === last};
    } catch { return initial(); }
  }

  function state() {
    return demo ?? progress;
  }

  function save(step, tried = false) {
    const next = {step, tried, complete: step === 2 * formats[exam].count};
    if (demo) {
      demo = next;
      return;
    }
    const latest = load();
    progress = latest.step > step ? latest : next;
    if (latest.step === step) progress.tried ||= latest.tried;
    try { localStorage.setItem(key(), JSON.stringify(progress)); }
    catch { /* Continue the current session when storage is disabled. */ }
  }

  function position() {
    return Math.floor(state().step / 2);
  }

  function unlocked() {
    return state().step % 2 === 1;
  }

  function taskPair() {
    const index = position();
    if (!demo) return bank?.exams[exam][index];
    const n = index + 3;
    return {
      text: "Сколько вершин у многоугольника с " + n + " сторонами?",
      answer: String(n), answer_type: "number",
      reserve: {text: "Сколько вершин у квадрата?", answer: "4", answer_type: "number"}
    };
  }

  function acceptBank(payload) {
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day14") return false;
    const safeImage = path => typeof path === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(path) && !path.includes("..");
    const validTask = (task, mode) => typeof task?.text === "string" && task.text.trim() &&
      (mode === "ege" && task.image == null || safeImage(task.image)) && window.ChronburgAnswers.valid(task);
    for (const [mode, {count}] of Object.entries(formats)) {
      const tasks = payload.exams?.[mode];
      if (!Array.isArray(tasks) || tasks.length !== count ||
          !tasks.every(task => validTask(task, mode) && validTask(task.reserve, mode))) return false;
    }
    bank = payload;
    render();
    return true;
  }

  function visibleHelp(message) {
    $("assemblyHelp").textContent = message;
  }

  function render() {
    const {complete} = state();
    const {title, count} = formats[exam];
    const placed = position();
    const canPlace = unlocked();
    const ready = !!(bank || demo);
    $("countStatus").textContent = placed + " из " + count + " осколков на месте";
    $("scene").classList.toggle("is-complete", complete);
    board.querySelector(".star-finished").hidden = !complete;
    $("modeCaption").textContent = title + (demo ? " · демонстрация" : "");
    $("openTask").hidden = canPlace || complete;
    $("openTask").disabled = !ready || $("openTask").hidden;
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Демонстрация завершена. Награда не сохраняется." :
      "Четырнадцатая Искра спасена. «Витражная звезда» добавлена на ёлку.";
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    for (const [index, piece] of pieces.entries()) {
      const active = index === placed && canPlace;
      const done = index < placed;
      piece.button.disabled = !active;
      piece.button.classList.toggle("is-placed", done);
      piece.button.classList.toggle("is-ready", active);
      piece.button.setAttribute("aria-pressed", String(active && selected));
      piece.button.setAttribute("aria-label", piece.name + (done ? " · установлен" : active ? "" : " · закрыт"));
      piece.slot.disabled = !active;
      piece.slot.setAttribute("aria-hidden", String(!active));
      piece.slot.classList.toggle("is-target", active);
      piece.slot.classList.toggle("is-placed", done);
      piece.mark.hidden = !active;
      piece.check.hidden = !done;
    }
    visibleHelp(complete ? "Все осколки на месте." : canPlace ?
      (selected ? "Нажми на подсвеченное место или перетащи осколок туда." : "Перетащи открытый осколок на подсвеченное место.") :
      ready ? "Реши задачу, чтобы открыть осколок." : "Дождись публикации заданий.");
    collection.refresh(exam);
  }

  function place(index, focusNext = true) {
    if (!unlocked() || index !== position()) return;
    save(state().step + 1);
    selected = false;
    render();
    if (focusNext) (state().complete ? $("rewardMap") : $("openTask")).focus({preventScroll: true});
  }

  function isOverSlot(event, piece) {
    return document.elementFromPoint(event.clientX, event.clientY)?.closest(".star-slot") === piece.slot;
  }

  function clearDrag() {
    if (!drag) return;
    drag.ghost?.remove();
    drag.piece.button.classList.remove("is-dragging");
    drag.piece.slot.classList.remove("over");
    drag = null;
  }

  function trackPointer(piece, index) {
    const button = piece.button;
    let swallowClick = false;
    button.addEventListener("click", event => {
      if (swallowClick && event.detail > 0) {
        swallowClick = false;
        return;
      }
      if (button.disabled) return;
      selected = !selected;
      render();
      if (selected) piece.slot.focus({preventScroll: true});
    });
    button.addEventListener("pointerdown", event => {
      if (button.disabled || drag || !event.isPrimary || event.button !== 0) return;
      swallowClick = false;
      drag = {piece, id: event.pointerId, x: event.clientX, y: event.clientY, ghost: null};
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId || drag.piece !== piece) return;
      if (!drag.ghost) {
        if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) <= 6) return;
        const ghost = document.createElement("div");
        ghost.className = "star-art star-ghost";
        ghost.style.clipPath = piece.clip;
        ghost.setAttribute("aria-hidden", "true");
        document.body.append(ghost);
        drag.ghost = ghost;
        button.classList.add("is-dragging");
      }
      const width = board.getBoundingClientRect().width;
      drag.ghost.style.width = width + "px";
      drag.ghost.style.left = (event.clientX - width * piece.anchor[0] / 100) + "px";
      drag.ghost.style.top = (event.clientY - width * piece.anchor[1] / 100) + "px";
      piece.slot.classList.toggle("over", isOverSlot(event, piece));
    });
    button.addEventListener("pointerup", event => {
      if (drag?.id !== event.pointerId || drag.piece !== piece) return;
      const moved = !!drag.ghost;
      const inside = moved && isOverSlot(event, piece);
      clearDrag();
      if (!moved) return;
      swallowClick = true;
      if (inside) place(index, event.pointerType !== "touch");
      else visibleHelp("Осколок вернулся на поднос. Перетащи его на подсвеченный участок.");
    });
    for (const event of ["pointercancel", "lostpointercapture"]) {
      button.addEventListener(event, e => {
        if (drag?.id === e.pointerId && drag.piece === piece) clearDrag();
      });
    }
  }

  function build() {
    const layout = exam === "oge" ? [leftTop, rightTop, bottom] : [leftTop, rightTop, rightBottom, leftBottom];
    pieces = layout.map(({name, mark: anchor, points}, index) => {
      const clip = "polygon(" + points.map(([x, y]) => `${x}% ${y}%`).join(",") + ")";
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "star-slot";
      slot.style.clipPath = clip;
      slot.setAttribute("aria-label", "Установить осколок " + (index + 1));
      const mark = document.createElement("span");
      mark.className = "star-mark";
      mark.style.left = anchor[0] + "%";
      mark.style.top = anchor[1] + "%";
      slot.append(mark);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "star-piece";
      const art = document.createElement("span");
      art.className = "star-art star-sample";
      art.style.clipPath = clip;
      const center = anchor[1] === 75 ? [50, 77] : anchor;
      art.style.transform = `translate(${50 - center[0]}%, ${50 - center[1]}%)`;
      const check = document.createElement("span");
      check.className = "star-piece-check";
      check.textContent = "✓";
      check.setAttribute("aria-hidden", "true");
      button.append(art, check);
      const piece = {slot, mark, button, check, clip, anchor, name};
      slot.addEventListener("click", () => {
        if (selected) place(index);
        else {
          visibleHelp("Сначала выбери открытый осколок на подносе.");
          button.focus({preventScroll: true});
        }
      });
      trackPointer(piece, index);
      return piece;
    });
    $("starSlots").replaceChildren(...pieces.map(({slot}) => slot));
    $("tray").replaceChildren(...pieces.map(({button}) => button));
  }

  function showTask() {
    const task = reserve ? pair.reserve : pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Задание · осколок " + (position() + 1);
    window.ChronburgMath.render($("taskText"), task.text);
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    const type = task.answer_type || "number";
    const help = {pi_set: "Вводи π или pi. Корни разделяй точкой с запятой.",
      product: "Запиши множители со скобками, например sin(x)*(3cos(x)-1)."}[type];
    $("formatHelp").textContent = help || "";
    $("formatHelp").hidden = !help;
    answer.inputMode = type === "number" ? "decimal" : "text";
    answer.value = "";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = reserve || !state().tried;
  }

  const taskButton = $("openTask");
  function openTask() {
    if (taskButton.disabled || dialog.open) return;
    pair = taskPair();
    if (!pair) return;
    reserve = false;
    showTask();
    dialog.showModal();
    answer.focus();
  }
  taskButton.addEventListener("click", openTask);
  taskButton.addEventListener("pointerup", event => {
    if (event.pointerType === "touch" && event.isPrimary &&
        document.elementFromPoint(event.clientX, event.clientY)?.closest("button") === taskButton) openTask();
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
    const {step} = state();
    if (!window.ChronburgAnswers.match(raw, reserve ? pair.reserve : pair)) {
      save(step, true);
      if (state().step !== step) {
        dialog.close();
        render();
        return;
      }
      $("answerFeedback").textContent = "Проверь решение. Осколок пока закрыт.";
      $("useReserve").hidden = reserve;
      return;
    }
    save(step + 1);
    dialog.close();
    render();
    if (unlocked()) pieces[position()].button.focus({preventScroll: true});
  });

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      clearDrag();
      exam = mode;
      progress = load();
      if (demo) demo = initial();
      selected = false;
      const url = new URL(location.href);
      url.searchParams.set("exam", exam);
      history.replaceState(null, "", url);
      build();
      render();
    });
  }
  $("teacherPanel").hidden = !preview;
  $("toggleDemo").addEventListener("click", () => {
    if (!preview) return;
    clearDrag();
    demo = demo ? null : initial();
    selected = false;
    render();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 14 payload");
      clearDrag();
      demo = null;
      selected = false;
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 14.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted || demo) return;
    const latest = load();
    if (latest.step >= progress.step) progress = latest;
    selected = false;
    render();
  });

  build();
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
