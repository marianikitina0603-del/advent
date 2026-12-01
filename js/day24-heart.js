"use strict";

(function () {
  const DAY = 24;
  const formats = {
    oge: {title: "ОГЭ", positions: [[27, 60], [50, 20], [73, 60]]},
    ege: {title: "ЕГЭ профиль", positions: [[25, 68], [32, 36], [50, 20], [68, 36], [75, 68]]}
  };
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const dialog = $("taskDialog");
  const answer = $("answer");
  const scene = $("scene");
  const openTask = $("openTask");
  const startHeart = $("startHeart");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load() ?? initial();
  let demo = null;
  let bank = null;
  let task = null;
  let reserve = false;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);
  const sockets = formats.ege.positions.map((_, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "heart-socket";
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    button.append(icon);
    button.addEventListener("click", () => installSpark(index));
    $("sockets").append(button);
    return {button, icon};
  });

  function key() {
    return "chronburg:2026:day24:" + exam + ":v1";
  }

  function initial() {
    return {charged: 0, pending: false, tried: false, complete: false};
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()));
      const count = formats[exam].positions.length;
      if (!Number.isInteger(saved?.charged) || saved.charged < 0 || saved.charged > count) return null;
      const pending = saved.charged < count && saved.pending === true;
      return {
        charged: saved.charged, pending,
        tried: saved.charged < count && !pending && saved.tried === true,
        complete: saved.charged === count && saved.complete === true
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
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day24") return false;
    const validTask = task => typeof task?.text === "string" && task.text.trim() &&
      (task.image == null || (typeof task.image === "string" && /^assets\/pic\/[a-z0-9_./-]+$/i.test(task.image) && !task.image.includes(".."))) &&
      window.ChronburgAnswers.valid(task);
    for (const [mode, {positions}] of Object.entries(formats)) {
      const tasks = payload.exams?.[mode];
      if (!Array.isArray(tasks) || tasks.length !== positions.length ||
          !tasks.every(task => validTask(task) && validTask(task.reserve))) return false;
    }
    bank = payload;
    render();
    return true;
  }

  function render() {
    const {charged, pending, complete} = state();
    const {title, positions} = formats[exam];
    const count = positions.length;
    const ready = !!(bank || demo);
    for (const [index, {button, icon}] of sockets.entries()) {
      const position = positions[index];
      const filled = !!position && index < charged;
      const active = !!position && pending && index === charged;
      button.hidden = !position;
      button.disabled = !ready || !active;
      button.classList.toggle("is-charged", filled);
      button.classList.toggle("is-ready", active);
      if (!position) continue;
      button.style.left = position[0] + "%";
      button.style.top = position[1] + "%";
      icon.textContent = filled || active ? "✦" : "◇";
      button.setAttribute("aria-label", "Гнездо " + (index + 1) +
        (filled ? ". Искра установлена." : active ? ". Установить искру." : ". Пусто."));
    }
    scene.classList.toggle("has-charge", charged > 0);
    scene.classList.toggle("complete", complete);
    scene.style.setProperty("--heart-charge", (.3 * charged / count).toFixed(2));
    $("chargeMeter").max = count;
    $("chargeMeter").value = charged;
    $("chargeCount").textContent = "Установлено " + charged + " из " + count + " искр";
    $("heartStatus").textContent = complete ? "Сердце запущено." :
      charged === count ? "Все искры на месте. Запусти Сердце." :
      pending ? "Искра готова. Установи её в подсвеченное гнездо." :
      charged === 0 ? "Реши задание, чтобы подготовить первую искру." :
      "Реши следующее задание, чтобы подготовить искру.";
    openTask.hidden = pending || charged === count;
    openTask.disabled = !ready || openTask.hidden;
    openTask.textContent = charged === 0 ? "Открыть задание" : "Открыть следующее задание";
    startHeart.hidden = complete || charged !== count;
    startHeart.disabled = !ready || startHeart.hidden;
    $("story").hidden = complete;
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Сердце запущено в демонстрации." :
      "Часы снова идут, и в Хронбурге встречают Новый год. Ёлочная игрушка «Сердце Хронбурга» добавлена в коллекцию.";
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

  function installSpark(index) {
    const current = refreshPlayer();
    if (!(bank || demo) || dialog.open || !current.pending || current.charged !== index) {
      render();
      return;
    }
    save({...current, charged: current.charged + 1, pending: false});
    render();
    (startHeart.hidden ? openTask : startHeart).focus();
  }

  startHeart.addEventListener("click", () => {
    const current = refreshPlayer();
    if (!(bank || demo) || dialog.open || current.complete || current.charged !== formats[exam].positions.length) {
      render();
      return;
    }
    save({...current, complete: true});
    render();
    $("rewardTitle").focus({preventScroll: true});
    scene.scrollIntoView({block: "start"});
  });

  openTask.addEventListener("click", () => {
    const current = refreshPlayer();
    const pair = taskPair(current.charged);
    if (!pair || current.pending || current.complete || dialog.open) {
      render();
      return;
    }
    task = {index: current.charged, pair};
    reserve = false;
    showTask();
    dialog.showModal();
    answer.focus();
  });

  function showTask() {
    const active = reserve ? task.pair.reserve : task.pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Задание · искра " + (task.index + 1);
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
    if (current.charged !== task.index || current.pending || current.complete) {
      dialog.close();
      render();
      return;
    }
    if (!window.ChronburgAnswers.match(raw, reserve ? task.pair.reserve : task.pair)) {
      save({...current, tried: true});
      $("answerFeedback").textContent = "Проверь решение и попробуй снова.";
      $("useReserve").hidden = reserve;
      return;
    }
    save({...current, pending: true, tried: false});
    dialog.close();
    render();
    sockets[current.charged].button.focus();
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
      render();
    });
  }
  $("teacherPanel").hidden = !preview;
  $("toggleDemo").addEventListener("click", () => {
    if (!preview) return;
    demo = demo ? null : initial();
    refreshPlayer();
    render();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 24 payload");
      if (dialog.open) dialog.close();
      demo = null;
      refreshPlayer();
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      render();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 24.";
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
