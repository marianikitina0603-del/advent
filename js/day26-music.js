"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const exam = query.get("exam") === "ege" ? "ege" : "oge";
  const releaseDate = "2026-12-26";
  const moscowDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const storageKey = "chronburg:2026:music26:v1";
  const turnsNeeded = 3;
  const choices = [...document.querySelectorAll('input[name="melody"]')];
  const scene = $("musicScene");
  const wind = $("windKey");
  const listen = $("listenMelody");
  const save = $("saveMelody");
  const audio = $("musicAudio");
  const state = readProgress();
  let selected = state.melody;
  let available = null;

  $("mapLink").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
  window.ChronburgCollection.mount($("chronburgCollection"), exam);

  function readProgress() {
    try {
      const stored = preview ? null : JSON.parse(localStorage.getItem(storageKey));
      const turns = Number.isInteger(stored?.turns) && stored.turns >= 0 && stored.turns <= turnsNeeded
        ? stored.turns : 0;
      const melody = turns === turnsNeeded && choices.some(choice => choice.value === stored?.melody)
        ? stored.melody : null;
      return {turns, melody};
    } catch {
      return {turns: 0, melody: null};
    }
  }

  function storeProgress() {
    if (preview) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch { /* The game can still be played without local storage. */ }
  }

  function refreshDate() {
    const parts = Object.fromEntries(moscowDate.formatToParts(new Date()).map(({type, value}) => [type, value]));
    const released = preview || [parts.year, parts.month, parts.day].join("-") >= releaseDate;
    if (available === released) return;
    available = released;
    $("musicBox").hidden = !available;
    $("musicStory").hidden = !available;
    if (!available) stopPlayback();
    render();
  }

  function render() {
    const wound = state.turns === turnsNeeded;
    wind.disabled = !available || wound;
    wind.style.setProperty("--key-angle", (state.turns * 90 - 30) + "deg");
    scene.classList.toggle("is-wound", available && wound);
    $("musicPlayer").hidden = !available || !wound;
    $("windStatus").dataset.status = available && wound ? "success" : "";
    $("windStatus").textContent = !available
      ? "Музыкальная шкатулка откроется 26 декабря по Москве."
      : wound
        ? "Шкатулка заведена. Можно слушать мелодии."
        : "Поверни ключ " + turnsNeeded + " раза. Сделано " + state.turns + " из " + turnsNeeded + ".";
    if (!available || !wound) return;
    for (const choice of choices) choice.checked = choice.value === selected;
    renderPlayback();
    save.disabled = !selected || selected === state.melody;
    const saved = choices.find(choice => choice.value === state.melody);
    $("musicResult").textContent = saved
      ? "Для праздника выбрана мелодия «" + saved.labels[0].querySelector("span").textContent + "»."
      : "";
  }

  function renderPlayback() {
    const playing = !audio.paused && !audio.ended;
    scene.classList.toggle("is-playing", playing);
    listen.disabled = !selected;
    listen.textContent = playing ? "Остановить" : "Послушать";
  }

  function stopPlayback() {
    audio.pause();
    audio.currentTime = 0;
    renderPlayback();
  }

  wind.addEventListener("click", () => {
    refreshDate();
    if (!available || state.turns === turnsNeeded) return;
    state.turns += 1;
    storeProgress();
    render();
    if (state.turns === turnsNeeded) choices[0].focus();
  });

  for (const choice of choices) {
    choice.addEventListener("change", () => {
      selected = choice.value;
      $("audioStatus").textContent = "";
      stopPlayback();
      render();
    });
  }

  listen.addEventListener("click", async () => {
    refreshDate();
    const track = choices.find(choice => choice.value === selected)?.dataset.track;
    if (!available || !track) return;
    $("audioStatus").textContent = "";
    if (!audio.paused && !audio.ended) {
      stopPlayback();
      return;
    }
    if (audio.getAttribute("src") !== track) audio.src = track;
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== "AbortError") {
        $("audioStatus").textContent = "Мелодия не загрузилась. Попробуй послушать ещё раз.";
      }
    }
    renderPlayback();
  });

  save.addEventListener("click", () => {
    refreshDate();
    if (!available || state.turns !== turnsNeeded || !selected || selected === state.melody) return;
    state.melody = selected;
    storeProgress();
    render();
    listen.focus({preventScroll: true});
  });

  for (const event of ["play", "pause", "ended", "error"]) {
    audio.addEventListener(event, renderPlayback);
  }
  refreshDate();
  window.addEventListener("pageshow", refreshDate);
  window.addEventListener("pagehide", stopPlayback);
  setInterval(refreshDate, 30000);
})();
