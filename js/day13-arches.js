"use strict";

(function () {
  const DAY = 13;
  const names = ["Арка снежинок", "Арка фонарей", "Арка звёзд", "Арка колоколов"];
  const formats = {oge: {title: "ОГЭ", count: 3}, ege: {title: "ЕГЭ профиль", count: 4}};
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const dialog = $("taskDialog");
  const world = $("archWorld");
  const background = $("scene").querySelector(".light-background");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load();
  let demo = null;
  let bank = null;
  let reserve = false;
  let openPair = null;
  let motion = null;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);
  const gates = names.map((_, index) => {
    const gate = document.createElement("div");
    const image = new Image();
    image.src = "assets/locations/day13_archway.webp";
    image.alt = "";
    gate.className = "arch-gate";
    gate.style.zIndex = names.length - index;
    gate.append(image);
    world.append(gate);
    return gate;
  });

  function key() {
    return "chronburg:2026:day13:" + exam + ":v1";
  }

  function initial() {
    return {step: 0, tried: false, complete: false};
  }

  // Each arch has two steps: a solved task opens it, then walking through clears it.
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      const last = 2 * formats[exam].count;
      if (!Number.isInteger(saved?.step) || saved.step < 0 || saved.step > last) return initial();
      return {step: saved.step, tried: saved.tried === true, complete: saved.step === last};
    } catch {
      return initial();
    }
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
    try {
      localStorage.setItem(key(), JSON.stringify(progress));
    } catch {
      // A browser that disallows storage can still play through the day.
    }
  }

  function position() {
    return Math.floor(state().step / 2);
  }

  function taskPair() {
    const index = position();
    if (!demo) return bank?.exams[exam][index];
    const n = index + 3;
    return {
      text: "Сколько сторон у многоугольника с " + n + " вершинами?",
      answer: String(n),
      answer_type: "number",
      reserve: {text: "Сколько сторон у квадрата?", answer: "4", answer_type: "number"}
    };
  }

  function acceptBank(payload) {
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      typeof task.image === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image) &&
      !task.image.includes("..") && window.ChronburgAnswers.valid(task);
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day13") return false;
    for (const [mode, {count}] of Object.entries(formats)) {
      const tasks = payload.exams?.[mode];
      if (!Array.isArray(tasks) || tasks.length !== count ||
          !tasks.every(task => validTask(task) && validTask(task.reserve))) return false;
    }
    bank = payload;
    render();
    return true;
  }

  function project(distance, lit) {
    const count = formats[exam].count;
    for (const [index, gate] of gates.entries()) {
      const depth = index + .83 - distance;
      gate.hidden = index >= count || depth <= .16;
      gate.classList.toggle("lit", index === lit);
      if (gate.hidden) continue;
      const scale = .83 / depth;
      gate.style.width = (40 * scale) + "%";
      gate.style.top = (54 + 34 * scale) + "%";
    }
    background.style.transform = "scale(" + (1 + distance * .055) + ")";
  }

  function render() {
    const {step, complete} = state();
    const {title, count} = formats[exam];
    const passed = position();
    const open = step % 2 === 1;
    const shown = motion?.from ?? passed;
    const finished = complete && !motion;
    $("countStatus").textContent = shown + " из " + count + " арок пройдено";
    $("archTitle").textContent = finished ? "Все арки пройдены" : names[shown];
    $("archHelp").textContent = motion ? "Проходим под аркой…" :
      finished ? "Огни горят, и путь к башне открыт." :
      open ? "Огни зажглись. Можно пройти под аркой." :
      bank || demo ? "Реши задачу, чтобы зажечь огни арки." : "Дождись публикации заданий.";
    $("openTask").hidden = open || finished || !!motion;
    $("openTask").disabled = !(bank || demo) || $("openTask").hidden;
    $("walkThrough").hidden = !open && !motion;
    $("walkThrough").disabled = !!motion;
    $("scene").classList.toggle("is-complete", finished);
    $("modeCaption").textContent = title + (demo ? " · демонстрация" : "");
    $("reward").hidden = !finished;
    $("rewardText").textContent = demo ? "Демонстрация завершена. Награда не сохраняется." :
      "Тринадцатая Искра спасена. «Праздничная арка» добавлена на ёлку.";
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    $("toggleDemo").disabled = $("importTasks").disabled = !!motion;
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
      $(mode).disabled = !!motion;
    }
    $("stageList").replaceChildren(...names.slice(0, count).map((name, index) => {
      const item = document.createElement("li");
      item.className = "light-route";
      item.textContent = name;
      if (index < shown) {
        item.classList.add("done");
        item.textContent += " ✓";
      } else if (index === shown) {
        item.classList.add("current");
        item.setAttribute("aria-current", "step");
      }
      return item;
    }));
    if (!motion) project(passed, open ? passed : -1);
    if (!motion) collection.refresh(exam);
  }

  function showTask() {
    const task = reserve ? openPair.reserve : openPair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : names[position()];
    window.ChronburgMath.render($("taskText"), task.text);
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    $("answer").value = "";
    $("answerFeedback").textContent = "";
    $("useReserve").hidden = reserve || !state().tried;
  }

  $("openTask").addEventListener("click", () => {
    if ($("openTask").disabled) return;
    openPair = taskPair();
    if (!openPair) return;
    reserve = false;
    showTask();
    dialog.showModal();
    $("answer").focus();
  });
  $("closeTask").addEventListener("click", () => dialog.close());
  $("useReserve").addEventListener("click", () => {
    reserve = true;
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
    const {step} = state();
    if (!window.ChronburgAnswers.match(answer, reserve ? openPair.reserve : openPair)) {
      save(step, true);
      if (state().step !== step) {
        dialog.close();
        render();
        return;
      }
      $("answerFeedback").textContent = "Проверь вычисления. Арка пока закрыта.";
      $("useReserve").hidden = reserve;
      return;
    }
    save(step + 1);
    dialog.close();
    render();
    if (!$("walkThrough").hidden) $("walkThrough").focus({preventScroll: true});
  });

  $("walkThrough").addEventListener("click", () => {
    const {step} = state();
    if (motion || step % 2 !== 1) return;
    const from = position();
    save(step + 1);
    const finish = () => {
      motion = null;
      render();
      (state().complete ? $("rewardMap") : $("openTask")).focus({preventScroll: true});
    };
    if (reducedMotion.matches || state().step !== step + 1) {
      finish();
      return;
    }
    motion = {from};
    render();
    const start = performance.now();
    function frame(time) {
      const fraction = Math.min(1, (time - start) / 1150);
      const distance = from + fraction * fraction * (3 - 2 * fraction);
      project(distance, from);
      if (fraction < 1) requestAnimationFrame(frame);
      else finish();
    }
    requestAnimationFrame(frame);
  });

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode || motion) return;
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
    if (!preview || motion) return;
    demo = demo ? null : initial();
    render();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (motion || !acceptBank(payload)) throw new Error("Invalid day 13 payload");
      demo = null;
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 13.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted || demo || motion) return;
    const latest = load();
    if (latest.step >= progress.step) progress = latest;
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
