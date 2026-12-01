"use strict";

(function () {
  const DAY = 20;
  const formats = {
    oge: {title: "ОГЭ", code: "704"},
    ege: {title: "ЕГЭ профиль", code: "086"}
  };
  const hints = {
    number_set: "Перечисли все значения через точку с запятой. Например, −2; 3.",
    pair_set: "Запиши каждую пару в скобках. Например, (1; 2); (−3; 4).",
    equation: "Введи уравнение целиком со знаком =. Степень можно записать через ^.",
    trig_general: "Запиши все серии корней через точку с запятой. Для π можно набрать pi. Одну серию можно записать в виде x = pi/5 + 2pi*k.",
    pi_set: "Перечисли все значения через точку с запятой. Для π можно набрать pi."
  };
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const dialog = $("taskDialog");
  const answer = $("answer");
  const codeEntry = $("code");
  const controls = $("codeControls");
  const openTask = $("openTask");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load() ?? initial();
  let demo = null;
  let bank = null;
  let pending = null;
  let reserve = false;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);

  function key() {
    return "chronburg:2026:day20:" + exam + ":v1";
  }

  function initial() {
    return {solved: 0, tried: false, complete: false};
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      const count = formats[exam].code.length;
      if (!Number.isInteger(saved?.solved) || saved.solved < 0 || saved.solved > count) return null;
      return {
        solved: saved.solved,
        tried: saved.solved < count && saved.tried === true,
        complete: saved.solved === count && saved.complete === true
      };
    } catch { return null; }
  }

  function state() {
    return demo ?? progress;
  }

  function refreshPlayer() {
    if (!demo) progress = load() ?? progress;
    return state();
  }

  function save(next) {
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
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day20") return false;
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      (task.image == null || (typeof task.image === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image) && !task.image.includes(".."))) &&
      window.ChronburgAnswers.valid(task);
    for (const [mode, {code}] of Object.entries(formats)) {
      const tasks = payload.exams?.[mode];
      if (!Array.isArray(tasks) || tasks.length !== code.length ||
          !tasks.every(task => validTask(task) && validTask(task.reserve))) return false;
    }
    bank = payload;
    render();
    return true;
  }

  function render() {
    const {solved, complete} = state();
    const {title, code} = formats[exam];
    const ready = !!(bank || demo);
    const allDigits = solved === code.length;
    const slots = Array.from(code, (digit, index) => {
      const slot = document.createElement("li");
      const found = index < solved;
      slot.textContent = found ? digit : "•";
      slot.classList.toggle("is-found", found);
      slot.setAttribute("aria-label", "Цифра " + (index + 1) + (found ? " — " + digit : " ещё не найдена"));
      return slot;
    });
    $("codeDigits").replaceChildren(...slots);
    $("countStatus").textContent = allDigits ? "Все цифры найдены." :
      solved === 0 ? "Найдено 0 из " + code.length + " цифр." :
      "Цифра " + solved + " — " + code[solved - 1] + ". Найдено " + solved + " из " + code.length + ".";
    openTask.disabled = !ready || allDigits;
    openTask.hidden = allDigits;
    openTask.textContent = solved > 0 ? "Открыть следующее задание" : "Открыть задание";
    controls.disabled = !ready || !allDigits || complete;
    codeStatus(allDigits ? "Введи найденные цифры слева направо." : "Панель включится, когда соберёшь все цифры.");
    $("safeConsole").hidden = complete;
    $("closedVault").hidden = complete;
    $("openVault").hidden = !complete;
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Сейф открыт в демонстрации." :
      "Двадцатая Искра спасена. «Ключ часовщика» добавлен на общую ёлку.";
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

  function codeStatus(message, invalid = false) {
    $("codeStatus").textContent = message;
    $("codeStatus").classList.toggle("is-wrong", invalid);
    codeEntry.setAttribute("aria-invalid", String(invalid));
  }

  function editCode(value) {
    codeEntry.value = value.replace(/[^0-9]/g, "").slice(0, formats[exam].code.length);
    codeStatus("Введи найденные цифры слева направо.");
  }

  openTask.addEventListener("click", () => {
    const current = refreshPlayer();
    const pair = taskPair(current.solved);
    if (!pair || dialog.open || current.complete) {
      render();
      return;
    }
    pending = {index: current.solved, pair};
    reserve = false;
    showTask();
    dialog.showModal();
    answer.focus();
  });

  function showTask() {
    const task = reserve ? pending.pair.reserve : pending.pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Задание · цифра " + (pending.index + 1);
    window.ChronburgMath.render($("taskText"), task.text, option => { answer.value = String(option); });
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), task.image);
    answer.inputMode = (task.answer_type || "number") === "number" ? "decimal" : "text";
    answer.value = "";
    $("answerHint").textContent = hints[task.answer_type] ?? "";
    $("answerHint").hidden = !hints[task.answer_type];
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
    if (current.solved !== pending.index) {
      dialog.close();
      render();
      return;
    }
    if (!window.ChronburgAnswers.match(raw, reserve ? pending.pair.reserve : pending.pair)) {
      save({...current, tried: true});
      $("answerFeedback").textContent = "Проверь решение и попробуй снова.";
      $("useReserve").hidden = reserve;
      return;
    }
    save({solved: current.solved + 1, tried: false, complete: false});
    dialog.close();
    render();
    if (!controls.disabled) codeEntry.focus({preventScroll: true});
  });

  codeEntry.addEventListener("input", () => editCode(codeEntry.value));
  $("keypad").addEventListener("click", event => {
    const digit = event.target.closest("[data-digit]")?.dataset.digit;
    if (digit !== undefined && !controls.disabled) editCode(codeEntry.value + digit);
  });
  $("clearCode").addEventListener("click", () => editCode(""));
  $("deleteDigit").addEventListener("click", () => editCode(codeEntry.value.slice(0, -1)));
  $("codeForm").addEventListener("submit", event => {
    event.preventDefault();
    const current = refreshPlayer();
    const {code} = formats[exam];
    if (!(bank || demo) || current.solved !== code.length || current.complete) {
      render();
      return;
    }
    if (codeEntry.value.length !== code.length) {
      codeStatus("Введи все " + code.length + " цифры.", true);
      return;
    }
    if (codeEntry.value !== code) {
      codeStatus("Код не подошёл. Сверь цифры и их порядок.", true);
      return;
    }
    save({...current, complete: true});
    codeEntry.value = "";
    render();
    $("rewardTitle").focus({preventScroll: true});
    $("scene").scrollIntoView({block: "start"});
  });

  for (const mode of Object.keys(formats)) {
    $(mode).addEventListener("click", () => {
      if (exam === mode) return;
      exam = mode;
      progress = load() ?? initial();
      if (demo) demo = initial();
      codeEntry.value = "";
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
    refreshPlayer();
    codeEntry.value = "";
    render();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (!acceptBank(payload)) throw new Error("Invalid day 20 payload");
      if (dialog.open) dialog.close();
      demo = null;
      refreshPlayer();
      codeEntry.value = "";
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 20.";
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
