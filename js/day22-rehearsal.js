"use strict";

(function () {
  const DAY = 22;
  const formats = {oge: {title: "ОГЭ", count: 3}, ege: {title: "ЕГЭ профиль", count: 5}};
  const names = ["Колокольчик", "Барабан", "Треугольник"];
  const phrases = [[0, 1, 2], [1, 2, 1], [2, 0, 1, 0], [1, 1, 0, 2], [0, 2, 0, 1, 2]];
  const finale = [0, 0, 2, 1, 0, 2, 0];
  const Audio = window.AudioContext || window.webkitAudioContext;
  const voices = [
    {frequency: 784, overtone: 1245, duration: .43},
    {frequency: 116, overtone: 0, duration: .23},
    {frequency: 1657, overtone: 2519, duration: .38}
  ];
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const dialog = $("taskDialog");
  const answer = $("answer");
  const score = $("score");
  const instruments = [...document.querySelectorAll(".rehearsal-instrument")];
  const playPhrase = $("playPhrase");
  const playFinale = $("playFinale");
  let exam = query.get("exam") === "ege" ? "ege" : "oge";
  let progress = load() ?? initial();
  let demo = null;
  let bank = null;
  let task = null;
  let reserve = false;
  let playback = null;
  let heard = false;
  let cursor = 0;
  let missed = false;
  let pulse = null;
  let audio = null;
  let volume = null;
  let soundOn = false;
  const collection = window.ChronburgCollection.mount($("chronburgCollection"), exam);

  function key() {
    return "chronburg:2026:day22:" + exam + ":v1";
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
    if (payload?.day !== DAY || payload.kind !== "chronburg-private-day22") return false;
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

  function renderControls() {
    const {solved, selected, complete} = state();
    const available = !!(bank || demo) && !complete;
    const active = available && !selected && !playback && heard;
    for (const button of instruments) button.disabled = !active;
    playPhrase.hidden = selected || complete;
    playPhrase.disabled = !available || !!playback;
    playPhrase.textContent = playback ? "Смотри на сцену…" : heard ? "Показать ещё раз" : "Показать фразу";
    $("resumeTask").hidden = !selected;
    $("resumeTask").disabled = !available;
    playFinale.disabled = !!playback;
    playFinale.textContent = playback ? "Оркестр играет…" : "Сыграть финал";
    score.hidden = !active;
    $("sound").hidden = !Audio;
    $("sound").setAttribute("aria-pressed", String(soundOn));
    $("sound").textContent = soundOn ? "Звук включён" : "Звук выключен";
    $("rehearsalStatus").textContent = complete ? "" :
      selected ? "Фраза сыграна. Задание можно открыть снова." :
      playback ? "Запомни порядок, в котором загораются инструменты." :
      missed ? "Порядок сбился. Начни фразу с первого инструмента или посмотри её ещё раз." :
      heard ? "Нажми инструменты в том же порядке. Сыграно " + cursor + " из " + phrases[solved].length + "." :
      "Запомни порядок подсветки и нажми инструменты в той же последовательности.";
  }

  function render() {
    const {solved, complete} = state();
    const {title, count} = formats[exam];
    const markers = Array.from({length: count}, (_, index) => {
      const node = document.createElement("span");
      node.textContent = "♪";
      node.classList.toggle("is-lit", index < solved);
      return node;
    });
    $("phraseProgress").replaceChildren(...markers);
    const notes = complete ? [] : phrases[solved].map(index => {
      const node = document.createElement("li");
      node.textContent = names[index];
      return node;
    });
    $("scoreNotes").replaceChildren(...notes);
    $("story").hidden = complete;
    $("scene").classList.toggle("complete", complete);
    $("countStatus").textContent = "Сыграно " + solved + " из " + count + " фраз";
    $("reward").hidden = !complete;
    $("rewardText").textContent = demo ? "Оркестр подготовился к празднику в демонстрации." :
      "Двадцать вторая Искра спасена. «Музыкальная шкатулка» добавлена на общую ёлку.";
    $("modeCaption").textContent = title + (demo ? " · демонстрация" : "");
    $("mapLink").href = $("rewardMap").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
    $("toggleDemo").textContent = demo ? "Выключить демонстрацию" : "Включить демонстрацию";
    $("toggleDemo").setAttribute("aria-pressed", String(!!demo));
    for (const mode of Object.keys(formats)) {
      $(mode).className = "btn " + (exam === mode ? "selected" : "secondary");
      $(mode).setAttribute("aria-pressed", String(exam === mode));
    }
    renderControls();
    collection.refresh(exam);
  }

  function tone(index) {
    if (!soundOn || audio?.state !== "running") return;
    const {frequency, overtone, duration} = voices[index];
    const now = audio.currentTime;
    for (const [pitch, amplitude] of [[frequency, .1], [overtone, .035]]) {
      if (!pitch) continue;
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.frequency.setValueAtTime(pitch, now);
      if (index === 1) oscillator.frequency.exponentialRampToValueAtTime(52, now + duration);
      envelope.gain.setValueAtTime(.001, now);
      envelope.gain.exponentialRampToValueAtTime(amplitude, now + .014);
      envelope.gain.exponentialRampToValueAtTime(.001, now + duration);
      oscillator.connect(envelope);
      envelope.connect(volume);
      oscillator.start(now);
      oscillator.stop(now + duration);
    }
  }

  function highlight(index) {
    for (const [note, button] of instruments.entries()) button.classList.toggle("is-sounding", note === index);
  }

  function resetPhrase() {
    playback = null;
    clearTimeout(pulse);
    highlight(-1);
    heard = missed = false;
    cursor = 0;
    score.open = false;
    render();
  }

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function play(sequence, isFinale) {
    const job = {};
    playback = job;
    clearTimeout(pulse);
    cursor = 0;
    missed = false;
    score.open = false;
    renderControls();
    for (const index of sequence) {
      if (playback !== job) return;
      highlight(index);
      tone(index);
      await wait(isFinale ? 260 : 510);
      if (playback !== job) return;
      highlight(-1);
      await wait(isFinale ? 110 : 160);
    }
    if (playback !== job) return;
    playback = null;
    if (!isFinale) heard = true;
    renderControls();
    if (!isFinale && (document.activeElement === document.body || document.activeElement === playPhrase)) {
      instruments[0].focus({preventScroll: true});
    }
  }

  playPhrase.addEventListener("click", () => {
    const shown = state().solved;
    const current = refreshPlayer();
    if (shown !== current.solved) {
      resetPhrase();
      return;
    }
    if (!(bank || demo) || current.complete || current.selected || playback) return;
    play(phrases[current.solved], false);
  });

  function openTask(expected) {
    const current = refreshPlayer();
    const pair = taskPair(current.solved);
    if (!pair || current.solved !== expected || current.complete || dialog.open) {
      resetPhrase();
      return;
    }
    save(current.solved, true, current.tried);
    task = {index: current.solved, pair};
    reserve = false;
    render();
    showTask();
    dialog.showModal();
    focusTask();
  }

  for (const [index, button] of instruments.entries()) {
    button.addEventListener("click", () => {
      const current = state();
      if (!(bank || demo) || !heard || playback || current.selected || current.complete) return;
      const notes = phrases[current.solved];
      clearTimeout(pulse);
      highlight(index);
      tone(index);
      pulse = setTimeout(() => highlight(-1), 300);
      missed = notes[cursor] !== index;
      cursor = missed ? 0 : cursor + 1;
      if (cursor === notes.length) openTask(current.solved);
      else renderControls();
    });
  }

  $("resumeTask").addEventListener("click", () => {
    const current = state();
    if (current.selected) openTask(current.solved);
  });

  $("sound").addEventListener("click", async () => {
    if (!Audio) return;
    soundOn = !soundOn;
    try {
      if (soundOn && !audio) {
        audio = new Audio();
        volume = audio.createGain();
        volume.connect(audio.destination);
      }
      volume.gain.value = soundOn ? .62 : 0;
      if (soundOn) await audio.resume();
    } catch {
      soundOn = false;
    }
    renderControls();
  });

  playFinale.addEventListener("click", () => {
    if (!state().complete || playback) return;
    $("scene").scrollIntoView({block: "start"});
    play(finale, true);
  });

  function appendTaskTable(target, data) {
    if (!Array.isArray(data?.columns) || !Array.isArray(data.rows) ||
        !data.rows.every(row => Array.isArray(row) && row.length === data.columns.length)) return;
    const table = document.createElement("table");
    table.className = "rehearsal-task-table";
    table.setAttribute("aria-label", "Условия тарифов");
    const header = table.createTHead().insertRow();
    for (const value of data.columns) {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = String(value);
      header.append(cell);
    }
    const body = table.createTBody();
    for (const values of data.rows) {
      const row = body.insertRow();
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = String(values[0]);
      row.append(label);
      for (const value of values.slice(1)) row.insertCell().textContent = String(value);
    }
    target.append(table);
  }

  function focusTask() {
    if ($("taskFigure").querySelector("table")) {
      $("taskTitle").focus({preventScroll: true});
      dialog.scrollTop = 0;
    } else answer.focus();
  }

  function showTask() {
    const active = reserve ? task.pair.reserve : task.pair;
    $("taskTitle").textContent = reserve ? "Резервное задание" : "Задание · фраза " + (task.index + 1);
    window.ChronburgMath.render($("taskText"), active.text, option => { answer.value = String(option); });
    $("taskFigure").replaceChildren();
    window.ChronburgMath.figure($("taskFigure"), active.image);
    appendTaskTable($("taskFigure"), active.table);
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
    focusTask();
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
      resetPhrase();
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
    resetPhrase();
    if (state().complete) {
      $("rewardTitle").focus({preventScroll: true});
      $("scene").scrollIntoView({block: "start"});
    } else playPhrase.focus({preventScroll: true});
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
      resetPhrase();
    });
  }
  $("teacherPanel").hidden = !preview;
  $("toggleDemo").addEventListener("click", () => {
    if (!preview) return;
    demo = demo ? null : initial();
    refreshPlayer();
    resetPhrase();
  });
  $("importTasks").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!preview || !file) return;
    try {
      if (!acceptBank(JSON.parse(await file.text()))) throw new Error("Invalid day 22 payload");
      if (dialog.open) dialog.close();
      demo = null;
      refreshPlayer();
      $("importStatus").textContent = "Комплект загружен для локальной проверки.";
      resetPhrase();
    } catch {
      $("importStatus").textContent = "Выбери полный закрытый JSON-комплект дня 22.";
    }
    event.target.value = "";
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted || demo) return;
    refreshPlayer();
    resetPhrase();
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
