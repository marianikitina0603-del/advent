"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const exam = query.get("exam") === "ege" ? "ege" : "oge";
  const moscowDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const storageKey = "chronburg:2026:rehearsal30:v1";
  const melodies = {
    waltz: {title: "Снежный вальс", file: "assets/audio/day26_waltz.mp3"},
    march: {title: "Марш фонарей", file: "assets/audio/day26_march.mp3"},
    chimes: {title: "Звон над площадью", file: "assets/audio/day26_chimes.mp3"}
  };
  const cues = [
    {label: "Зажечь огни", prompt: "Зажги огни на площади."},
    {label: "Дать сигнал оркестру", prompt: "Огни горят. Дай сигнал оркестру."},
    {label: "Проверить башенные часы", prompt: "Оркестр вступил. Проверь, как звучат башенные часы."}
  ];
  const bulbs = [
    [28.4,36.4], [27.1,40.5], [29.0,42.4], [26.4,45.2], [28.2,47.2], [30.5,46.6],
    [25.0,49.9], [27.1,51.4], [30.3,52.5], [31.9,51.1], [23.9,54.9], [26.5,56.7],
    [29.4,57.8], [32.8,56.9], [22.7,59.7], [25.9,62.2], [28.9,63.3], [34.3,61.3],
    [21.1,65.1], [24.5,67.1], [29.5,68.5], [32.4,67.6], [35.9,66.6],
    [20.4,70.7], [23.5,72.0], [27.4,73.6], [31.1,73.2], [35.8,72.6], [38.0,74.4]
  ];
  const scene = $("rehearsalScene");
  const music = $("rehearsalMusic");
  const bell = $("rehearsalBell");
  const listen = $("listenRehearsal");
  const points = [...$("cuePoints").querySelectorAll("button")];
  const buttons = [...$("cueButtons").querySelectorAll("button")];
  const feedback = $("audioStatus");
  let best = readStep();
  let step = best;
  let available = null;

  $("mapLink").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
  $("finaleLink").href = "day31.html?exam=" + exam + (preview ? "&preview=1" : "");
  window.ChronburgCollection.mount($("chronburgCollection"), exam);
  for (const [left, top] of bulbs) {
    const bulb = document.createElement("span");
    bulb.className = "rehearsal-bulb";
    bulb.style.left = left + "%";
    bulb.style.top = top + "%";
    $("rehearsalLights").append(bulb);
  }

  function readStep() {
    try {
      const value = Number(preview ? null : localStorage.getItem(storageKey));
      return Number.isInteger(value) && value >= 0 && value <= cues.length ? value : 0;
    } catch { return 0; }
  }

  function saveStep() {
    if (step <= best) return;
    best = step;
    if (preview) return;
    try { localStorage.setItem(storageKey, String(best)); }
    catch { /* The rehearsal can continue without local storage. */ }
  }

  function selectedMelody() {
    try {
      const saved = JSON.parse(localStorage.getItem("chronburg:2026:music26:v1"));
      if (saved?.turns === 3 && Object.hasOwn(melodies, saved.melody)) return melodies[saved.melody];
    } catch { /* Use the default choice when the music box has no saved melody. */ }
    return melodies.waltz;
  }

  function refreshDate() {
    const parts = Object.fromEntries(moscowDate.formatToParts(new Date()).map(({type, value}) => [type, value]));
    const today = [parts.year, parts.month, parts.day].join("-");
    const released = preview || today >= "2026-12-30";
    $("finaleLink").hidden = !preview && today < "2026-12-31";
    if (available === released) return;
    available = released;
    if (!available) stopAudio();
    render();
  }

  function render() {
    const complete = step === cues.length;
    scene.dataset.step = available ? String(step) : "0";
    for (const id of ["cuePanel", "rehearsalStory"]) $(id).hidden = !available;
    $("cuePoints").hidden = !available || complete;
    const status = $("rehearsalStatus");
    status.dataset.status = available && complete ? "success" : "";
    status.textContent = !available ? "Генеральная репетиция откроется 30 декабря по Москве."
      : complete ? "Генеральная репетиция завершена." : cues[step].prompt;
    if (!available) return;

    for (const [index, cue] of cues.entries()) {
      const state = index < step ? "done" : index === step ? "current" : "waiting";
      for (const button of [points[index], buttons[index]]) {
        button.dataset.state = state;
        button.disabled = state !== "current";
        button.setAttribute("aria-label", cue.label + (state === "done" ? " · готово" : ""));
      }
    }
    $("rehearsalMelody").textContent = "Мелодия репетиции — «" + selectedMelody().title + "».";
    listen.hidden = step < 2;
    $("rehearsalFinish").hidden = !complete;
    updateListen();
  }

  function setFeedback(message) {
    feedback.textContent = message;
    feedback.hidden = !message;
  }

  function updateListen() {
    listen.textContent = music.paused || music.ended ? "Послушать мелодию" : "Остановить мелодию";
  }

  function stopAudio() {
    for (const player of [music, bell]) {
      player.pause();
      player.currentTime = 0;
    }
    setFeedback("");
    updateListen();
  }

  async function play(player, message) {
    setFeedback("");
    try { await player.play(); }
    catch (error) {
      if (error.name !== "AbortError") setFeedback(message);
    }
  }

  function startMusic() {
    const {file} = selectedMelody();
    if (music.getAttribute("src") !== file) music.src = file;
    music.currentTime = 0;
    play(music, "Мелодия не загрузилась. Попробуй послушать ещё раз.");
  }

  function takeCue(position, controls) {
    refreshDate();
    if (!available || step !== position) return;
    step += 1;
    saveStep();
    render();
    if (position === 1) startMusic();
    if (position === 2) {
      bell.currentTime = 0;
      play(bell, "Пробный бой часов не воспроизвёлся.");
    }
    (controls[step] || $("replayRehearsal")).focus({preventScroll: true});
  }

  for (const controls of [points, buttons]) {
    controls.forEach((button, index) => button.addEventListener("click", () => takeCue(index, controls)));
  }
  listen.addEventListener("click", () => {
    if (music.paused || music.ended) startMusic();
    else {
      music.pause();
      music.currentTime = 0;
    }
  });
  for (const event of ["play", "pause", "ended", "error"]) music.addEventListener(event, updateListen);
  $("replayRehearsal").addEventListener("click", () => {
    if (!available) return;
    stopAudio();
    step = 0;
    render();
    buttons[0].focus({preventScroll: true});
  });
  refreshDate();
  window.addEventListener("pageshow", () => {
    refreshDate();
    if (available) render();
  });
  window.addEventListener("pagehide", stopAudio);
  setInterval(refreshDate, 30000);
})();
