"use strict";

(function () {
  const DAY = 16;
  const formats = {
    oge: {title: "ОГЭ", bins: [2, 0, 1]},
    ege: {title: "ЕГЭ профиль", bins: [2, 0, 3, 1]}
  };
  const contents = [
    {item: "Праздничный свиток", box: "Свитки", color: "#64482c", image: "assets/locations/day16_scroll.webp"},
    {item: "Новогодние открытки", box: "Открытки", color: "#63383c", image: "assets/locations/day16_cards.webp"},
    {item: "Гирлянда", box: "Гирлянды", color: "#365444", image: "assets/locations/day16_lights.webp"},
    {item: "Ёлочные шары", box: "Ёлочные игрушки", color: "#364c64", image: "assets/locations/day16_baubles.webp"}
  ];
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const worktop = $("worktop");
  const bins = $("bins");
  const dialog = $("taskDialog");
  const answer = $("answer");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load() ?? initial();
  let demo = null;
  let bank = null;
  let selected = null;
  let drag = null;
  let opened = null;
  let reserve = false;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);
  const items = contents.map(({item, image}, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "archive-item";
    button.setAttribute("aria-label", item);
    // Put the items in a different order than their labeled boxes.
    button.style.setProperty("--archive-column", [2, 1, 3, 4][index]);
    button.append(picture(image));
    trackPointer(button, index);
    worktop.append(button);
    return button;
  });
  const boxes = contents.map(({box: label, color, image}, index) => {
    const box = document.createElement("button");
    box.type = "button";
    box.className = "archive-bin";
    box.dataset.index = String(index);
    box.style.setProperty("--archive-bin-color", color);
    const preview = picture(image);
    const check = document.createElement("span");
    check.className = "archive-bin-done";
    check.setAttribute("aria-hidden", "true");
    check.textContent = "✓";
    const caption = document.createElement("span");
    caption.textContent = label;
    box.append(preview, check, caption);
    box.addEventListener("click", () => {
      if (selected === null) {
        notice("Сначала выбери вещь на столе.");
        return;
      }
      putAway(selected, box);
    });
    return {box, label, preview, check};
  });

  function picture(path) {
    const img = new Image();
    img.src = path;
    img.alt = "";
    img.draggable = false;
    return img;
  }

  function key() {
    return "chronburg:2026:day16:" + exam + ":v1";
  }

  function initial() {
    return {solved: [], pending: null, tried: false, complete: false};
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      if (!Array.isArray(saved?.solved)) return null;
      const validIndex = index => formats[exam].bins.includes(index);
      const solved = Array.from(new Set(saved.solved.filter(validIndex)));
      const pending = validIndex(saved.pending) && !solved.includes(saved.pending) ? saved.pending : null;
      return {solved, pending, tried: pending !== null && saved.tried === true,
        complete: solved.length === formats[exam].bins.length};
    } catch { return null; }
  }

  function state() {
    return demo ?? progress;
  }

  function refreshProgress() {
    if (!demo) progress = load() ?? progress;
    return state();
  }

  function save(next) {
    next.complete = next.solved.length === formats[exam].bins.length;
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
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day16") return false;
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      (task.image == null || (typeof task.image === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image) && !task.image.includes(".."))) &&
      window.ChronburgAnswers.valid(task);
    for (const [mode, format] of Object.entries(formats)) {
      const tasks = payload.exams?.[mode];
      if (!Array.isArray(tasks) || tasks.length !== format.bins.length ||
          !tasks.every(task => validTask(task) && validTask(task.reserve))) return false;
    }
    bank = payload;
    render();
    return true;
  }

  function notice(message) {
    $("sortStatus").textContent = message;
  }

  function render() {
    const {solved, pending, complete} = state();
    const {title, bins: layout} = formats[exam];
    const ready = !!(bank || demo) && !complete;
    for (const [index, item] of items.entries()) {
      const done = solved.includes(index);
      const onTable = layout.includes(index) && index !== pending && !done;
      const {box, label, preview, check} = boxes[index];
      item.hidden = !onTable;
      item.disabled = !onTable || !ready || pending !== null;
      item.setAttribute("aria-pressed", String(index === selected));
      box.disabled = !ready || pending !== null || done;
      box.classList.toggle("has-item", index === pending || done);
      box.classList.toggle("is-pending", index === pending);
      box.classList.toggle("is-done", done);
      box.setAttribute("aria-label", label + (done ? " · убрано" : index === pending ? " · ждёт ответа" : ""));
      preview.hidden = index !== pending && !done;
      check.hidden = !done;
    }
    $("modeCaption").textContent = title + (demo ? " · демонстрация" : "");
    $("countStatus").textContent = solved.length + " из " + layout.length + " вещей убрано";
    $("scene").classList.toggle("is-complete", complete);
    $("sortHelp").hidden = complete || pending !== null;
    $("openTask").hidden = !ready || pending === null;
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Демонстрация завершена. Награда не сохраняется." :
      "Шестнадцатая Искра спасена. «Сундучок архива» добавлен на ёлку.";
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    collection.refresh(exam);
  }

  function arrange() {
    const layout = formats[exam].bins;
    for (const node of [worktop, bins]) node.style.setProperty("--archive-count", layout.length);
    bins.replaceChildren(...layout.map(index => boxes[index].box));
    selected = null;
    notice("");
    render();
  }

  function choose(index) {
    if (items[index].disabled) return;
    selected = selected === index ? null : index;
    notice(selected === null ? "" : contents[index].item + ". Выбери коробку.");
    render();
  }

  function putAway(index, box) {
    const current = refreshProgress();
    if (!(bank || demo) || current.complete || current.pending !== null || current.solved.includes(index)) {
      selected = null;
      render();
      return;
    }
    if (!box || Number(box.dataset.index) !== index) {
      notice(box ? "Эта вещь хранится в другой коробке." : "Вещь вернулась на стол. Перенеси её в коробку.");
      return;
    }
    selected = null;
    notice("");
    save({...current, pending: index, tried: false});
    render();
    openTask();
  }

  function binAt(event) {
    const box = document.elementFromPoint(event.clientX, event.clientY)?.closest(".archive-bin");
    return box && !box.disabled ? box : null;
  }

  function clearDrag() {
    if (!drag) return;
    drag.ghost?.remove();
    drag.over?.classList.remove("over");
    drag.button.classList.remove("is-dragging");
    drag = null;
  }

  function trackPointer(button, index) {
    let swallowClick = false;
    button.addEventListener("click", event => {
      if (swallowClick && event.detail > 0) {
        swallowClick = false;
        return;
      }
      choose(index);
    });
    button.addEventListener("pointerdown", event => {
      if (drag || button.disabled || !event.isPrimary || event.button !== 0) return;
      swallowClick = false;
      drag = {button, id: event.pointerId, x: event.clientX, y: event.clientY, ghost: null, over: null};
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId) return;
      if (!drag.ghost) {
        if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) <= 6) return;
        const ghost = document.createElement("div");
        ghost.className = "archive-drag";
        const rect = button.getBoundingClientRect();
        ghost.style.width = rect.width + "px";
        ghost.style.height = rect.height + "px";
        ghost.setAttribute("aria-hidden", "true");
        ghost.append(picture(contents[index].image));
        document.body.append(ghost);
        drag.ghost = ghost;
        button.classList.add("is-dragging");
      }
      drag.ghost.style.left = event.clientX + "px";
      drag.ghost.style.top = event.clientY + "px";
      const over = binAt(event);
      if (over !== drag.over) {
        drag.over?.classList.remove("over");
        over?.classList.add("over");
        drag.over = over;
      }
    });
    button.addEventListener("pointerup", event => {
      if (drag?.id !== event.pointerId) return;
      const moved = !!drag.ghost;
      const over = moved ? binAt(event) : null;
      clearDrag();
      if (moved) {
        swallowClick = true;
        putAway(index, over);
      } else if (event.pointerType === "touch") {
        swallowClick = true;
        choose(index);
      }
    });
    for (const event of ["pointercancel", "lostpointercapture"]) {
      button.addEventListener(event, e => {
        if (drag?.id === e.pointerId) clearDrag();
      });
    }
  }

  function showTask() {
    const task = reserve ? opened.pair.reserve : opened.pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : contents[opened.index].item;
    window.ChronburgMath.render($("taskText"), task.text, option => { answer.value = String(option); });
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    answer.inputMode = (task.answer_type || "number") === "number" ? "decimal" : "numeric";
    answer.value = "";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = reserve || !state().tried;
  }

  function openTask() {
    if (dialog.open) return;
    const {pending} = state();
    const pair = pending === null ? null : taskPair(pending);
    if (!pair) return;
    opened = {index: pending, pair};
    reserve = false;
    showTask();
    dialog.showModal();
    answer.focus();
  }

  $("openTask").addEventListener("click", openTask);
  $("closeTask").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (state().pending !== null && !$("openTask").hidden) $("openTask").focus({preventScroll: true});
  });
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
    const current = refreshProgress();
    if (current.pending !== opened.index) {
      dialog.close();
      render();
      return;
    }
    if (!window.ChronburgAnswers.match(raw, reserve ? opened.pair.reserve : opened.pair)) {
      save({...current, tried: true});
      $("answerFeedback").textContent = "Проверь решение и попробуй снова.";
      $("useReserve").hidden = reserve;
      return;
    }
    save({solved: [...current.solved, opened.index], pending: null, tried: false});
    dialog.close();
    notice(state().complete ? "Стол свободен, все вещи на своих местах." : "Вещь на месте.");
    render();
    const next = state().complete ? $("rewardMap") : items.find(item => !item.disabled);
    next?.focus({preventScroll: true});
  });

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      clearDrag();
      exam = mode;
      progress = load() ?? initial();
      if (demo) demo = initial();
      const url = new URL(location.href);
      url.searchParams.set("exam", exam);
      history.replaceState(null, "", url);
      arrange();
    });
  }
  $("teacherPanel").hidden = !preview;
  $("toggleDemo").addEventListener("click", () => {
    if (!preview) return;
    clearDrag();
    demo = demo ? null : initial();
    arrange();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 16 payload");
      clearDrag();
      demo = null;
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      arrange();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 16.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted || demo) return;
    refreshProgress();
    arrange();
  });

  arrange();
  window.ChronburgRelease.attach({
    day: DAY,
    onReady: acceptBank,
    onStatus(message, kind) {
      $("releaseStatus").textContent = message;
      $("releaseStatus").dataset.status = kind;
    }
  });
})();
