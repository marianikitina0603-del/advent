"use strict";

(function () {
  const DAY = 12;
  const TICKS = 12;
  const STEP = 2 * Math.PI / TICKS;
  const rings = [
    {name: "Азимут", radius: 164, offset: 2},
    {name: "Высота", radius: 130, offset: 10},
    {name: "Часовой угол", radius: 96, offset: 3},
    {name: "Синхронизация", radius: 62, offset: 9}
  ];
  const formats = {oge: {title: "ОГЭ", count: 3}, ege: {title: "ЕГЭ профиль", count: 4}};
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load();
  let demo = null;
  let bank = null;
  let useReserve = false;
  let drag = null;
  const dialog = $("taskDialog");
  const dial = $("dial");
  const context = dial.getContext("2d");
  const firstStory = $("story").textContent;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);

  function initial() {
    return {solved: 0, offset: rings[0].offset, errors: [], complete: false};
  }

  function key() {
    return "chronburg:2026:day12:" + exam + ":v1";
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      if (!saved || !Number.isInteger(saved.solved) || saved.solved < 0 ||
          saved.solved > formats[exam].count) return initial();
      const complete = saved.solved === formats[exam].count;
      const offset = Number.isInteger(saved.offset) && saved.offset >= 0 && saved.offset < TICKS
        ? saved.offset : rings[Math.min(saved.solved, formats[exam].count - 1)].offset;
      const errors = Array.isArray(saved.errors) ? saved.errors.filter(i => Number.isInteger(i) && i >= 0 && i < formats[exam].count) : [];
      return {solved: saved.solved, offset, errors, complete};
    } catch {
      return initial();
    }
  }

  function save() {
    if (demo) return true;
    const stored = load();
    if (stored.solved > progress.solved) {
      progress = stored;
      return false;
    }
    progress.errors = [...new Set([...stored.errors, ...progress.errors])];
    try {
      localStorage.setItem(key(), JSON.stringify(progress));
    } catch {
      // Keep the current session playable if the browser blocks local storage.
    }
    return true;
  }

  function state() {
    return demo ?? progress;
  }

  function ready() {
    return !!(bank || demo);
  }

  function canTurn() {
    return ready() && !state().complete && state().offset !== 0;
  }

  function validateBank(payload) {
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day12") return false;
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      typeof task.image === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image) &&
      !task.image.includes("..") && window.ChronburgAnswers.valid(task);
    return Object.entries(formats).every(([mode, format]) => {
      const tasks = payload.exams?.[mode];
      return Array.isArray(tasks) && tasks.length === format.count &&
        tasks.every(task => validTask(task) && validTask(task.reserve));
    });
  }

  function acceptBank(payload) {
    if (!validateBank(payload)) return false;
    bank = payload;
    render();
    return true;
  }

  function demoPair(i) {
    const n = 3 + i;
    return {
      text: "Сколько вершин у многоугольника с " + n + " сторонами?",
      answer: String(n),
      answer_type: "number",
      reserve: {text: "У треугольника три стороны. Сколько у него углов?", answer: "3", answer_type: "number"}
    };
  }

  function taskPair() {
    return demo ? demoPair(state().solved) : bank?.exams[exam][state().solved];
  }

  function mapURL() {
    return "index.html?exam=" + exam + (preview ? "&preview=1" : "");
  }

  function drawDial() {
    const ctx = context;
    const center = dial.width / 2;
    const current = state();
    const count = formats[exam].count;
    ctx.clearRect(0, 0, dial.width, dial.height);
    function circle(radius, fill, stroke, lineWidth = 1) {
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.lineWidth = lineWidth;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    }
    function polar(radius, index) {
      return [center + radius * Math.sin(index * STEP), center - radius * Math.cos(index * STEP)];
    }
    const brass = ctx.createLinearGradient(24, 20, 366, 420);
    brass.addColorStop(0, "#382b25");
    brass.addColorStop(.28, "#d5ae6e");
    brass.addColorStop(.61, "#674a32");
    brass.addColorStop(.84, "#c39657");
    brass.addColorStop(1, "#6b4e34");
    const glass = ctx.createRadialGradient(center, center, 18, center, center, 182);
    glass.addColorStop(0, "#183450");
    glass.addColorStop(1, "#0a192d");
    circle(198, brass, "#d2ab6e", 2);
    circle(187, glass, "#46372b", 2);
    circle(182, null, "#b79a6d", 1);
    for (let i = 0; i < count; i++) {
      const ring = rings[i];
      const done = i < current.solved;
      const active = i === current.solved;
      const offset = done ? 0 : active ? current.offset : ring.offset;
      const rim = done ? "#7bcebb" : active ? "#dfb67c" : "#65738a";
      circle(ring.radius, null, rim, active ? 4 : 2);
      circle(ring.radius - 9, null, "#425777", 1);
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let tick = 0; tick < TICKS; tick++) {
        const at = tick + offset;
        ctx.moveTo(...polar(ring.radius - 7, at));
        ctx.lineTo(...polar(ring.radius - 2, at));
      }
      ctx.stroke();
      const [x, y] = polar(ring.radius, offset);
      ctx.save();
      ctx.translate(x, y);
      if (active || done) {
        ctx.shadowBlur = 13;
        ctx.shadowColor = done ? "#8ae5cb" : "#ffca75";
      }
      ctx.fillStyle = done ? "#b2f2df" : active ? "#ffdf9d" : "#92a1b5";
      ctx.beginPath();
      for (let point = 0; point < 8; point++) {
        const radius = point % 2 === 0 ? 9 : 3.5;
        const angle = point * Math.PI / 4;
        ctx.lineTo(Math.sin(angle) * radius, -Math.cos(angle) * radius);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(center, 39);
    ctx.lineTo(center, current.complete ? center - 45 : center - rings[current.solved].radius + 10);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#f9d38a";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(center - 8, 20);
    ctx.lineTo(center + 8, 20);
    ctx.lineTo(center, 39);
    ctx.closePath();
    ctx.fillStyle = "#f5d29b";
    ctx.fill();
    circle(20, "#14253d", "#a88559", 1.5);
    ctx.fillStyle = "#e9bf7a";
    ctx.font = "22px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦", center, center + 1);
  }

  function render() {
    const {solved, offset, complete} = state();
    const {title, count} = formats[exam];
    $("countStatus").textContent = solved + " из " + count + " колец";
    $("sceneStatus").textContent = complete ? "Телескоп настроен" : "Приборы ждут настройки";
    $("scene").classList.toggle("is-complete", complete);
    $("modeCaption").textContent = title + (demo ? " · демонстрация" : "");
    $("ringTitle").textContent = complete ? "Кольца совмещены" : rings[solved].name;
    $("ringHelp").textContent = complete ? "Телескоп снова может вести наблюдение." :
      "Поверни активное кольцо, чтобы отметка совпала с верхней риской.";
    $("ringPosition").textContent = complete ? "" : !ready() ? "Настройка откроется вместе с заданиями." :
      offset === 0 ? "Отметка на риске. Открой задание." :
      "Отметка на " + (30 * Math.min(offset, TICKS - offset)) + "° " +
        (offset <= TICKS / 2 ? "правее верхней риски." : "левее верхней риски.");
    $("turnLeft").disabled = $("turnRight").disabled = !canTurn();
    $("turnLeft").parentElement.hidden = complete;
    dial.classList.toggle("is-adjustable", canTurn());
    $("openTask").hidden = complete;
    $("openTask").disabled = !ready() || complete || offset !== 0;
    $("reward").hidden = !complete;
    $("story").textContent = complete && !demo
      ? "Тик: «В луче проявились линии. Похоже, телескоп высветил часть чертежа»."
      : firstStory;
    $("blueprint").hidden = !!demo;
    $("rewardText").textContent = demo ? "Демонстрация завершена. Награда не сохраняется." :
      "Двенадцатая Искра спасена. «Кольцо обсерватории» добавлено в коллекцию.";
    $("mapLink").href = $("rewardMap").href = mapURL();
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    $("stageList").replaceChildren(...rings.slice(0, count).map((ring, i) => {
      const item = document.createElement("li");
      item.className = "light-route";
      item.textContent = ring.name;
      if (i < solved) {
        item.classList.add("done");
        item.textContent += " ✓";
      } else if (i === solved) {
        item.classList.add("current");
        item.setAttribute("aria-current", "step");
      }
      return item;
    }));
    drawDial();
    collection.refresh(exam);
  }

  function turn(direction) {
    if (!canTurn()) return false;
    state().offset = (state().offset + direction + TICKS) % TICKS;
    save();
    render();
    if (state().offset === 0) $("openTask").focus({preventScroll: true});
    return true;
  }

  function pointerAngle(event) {
    const bounds = dial.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    return {angle: Math.atan2(x, -y), distance: Math.hypot(x, y)};
  }

  dial.addEventListener("pointerdown", event => {
    if (!event.isPrimary || !canTurn()) return;
    const {angle, distance} = pointerAngle(event);
    if (distance < .08 || distance > .49) return;
    drag = {id: event.pointerId, angle, remaining: 0};
    dial.setPointerCapture(event.pointerId);
  });
  dial.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const {angle} = pointerAngle(event);
    const delta = angle - drag.angle;
    drag.angle = angle;
    drag.remaining += Math.atan2(Math.sin(delta), Math.cos(delta));
    while (Math.abs(drag.remaining) >= STEP) {
      const direction = Math.sign(drag.remaining);
      drag.remaining -= direction * STEP;
      if (!turn(direction)) break;
    }
  });
  dial.addEventListener("lostpointercapture", () => { drag = null; });
  $("turnLeft").addEventListener("click", () => turn(-1));
  $("turnRight").addEventListener("click", () => turn(1));

  function showTask() {
    const pair = taskPair();
    const task = useReserve ? pair.reserve : pair;
    $("taskTitle").textContent = demo ? "Демонстрационное задание" :
      useReserve ? "Резервное задание" : "Задание · " + rings[state().solved].name;
    window.ChronburgMath.render($("taskText"), task.text);
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    $("answer").value = "";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = useReserve || !state().errors.includes(state().solved);
  }

  $("openTask").addEventListener("click", () => {
    if ($("openTask").disabled || !taskPair()) return;
    useReserve = false;
    showTask();
    dialog.showModal();
    $("answer").focus();
  });
  $("closeTask").addEventListener("click", () => dialog.close());
  $("useReserve").addEventListener("click", () => {
    useReserve = true;
    showTask();
    $("answer").focus();
  });
  $("answerForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!dialog.open) return;
    const answer = $("answer").value.trim();
    if (!answer) {
      $("answerFeedback").textContent = "Введи ответ.";
      return;
    }
    const pair = taskPair();
    const current = state();
    if (!window.ChronburgAnswers.match(answer, useReserve ? pair.reserve : pair)) {
      if (!current.errors.includes(current.solved)) current.errors.push(current.solved);
      if (!save()) {
        dialog.close();
        render();
        return;
      }
      $("answerFeedback").textContent = "Проверь вычисления. Кольцо остаётся на риске.";
      $("useReserve").hidden = useReserve;
      return;
    }
    current.solved++;
    current.complete = current.solved === formats[exam].count;
    current.offset = current.complete ? 0 : rings[current.solved].offset;
    save();
    dialog.close();
    render();
    (state().complete ? $("rewardMap") : $("turnLeft")).focus({preventScroll: true});
  });

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      exam = mode;
      progress = load();
      if (demo) demo = initial();
      $("blueprint").open = false;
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
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Incomplete day 12 payload");
      demo = null;
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 12.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", () => {
    if (!demo) progress = load();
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
