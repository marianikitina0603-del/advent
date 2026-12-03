"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const exam = query.get("exam") === "ege" ? "ege" : "oge";
  const openDate = Date.parse("2026-12-31T00:00:00+03:00");
  const midnight = Date.parse("2027-01-01T00:00:00+03:00");
  const period = 1000;
  const strikes = 12;
  const duration = 12800;
  const storageKey = "chronburg:2026:finale31:v1";
  const finalArtwork = "assets/locations/day31_midnight_square.webp";
  const bellFile = "assets/audio/day31_new_year_chimes.mp3";
  const collection = window.ChronburgCollection;
  const scene = $("finalScene");
  const sceneHeart = $("sceneHeart");
  const action = $("finalStart");
  const sound = $("finalSound");
  const Audio = window.AudioContext || window.webkitAudioContext;
  const saved = readState();

  let phase = null;
  let armed = saved.armed;
  let seen = saved.seen;
  let startedAt = 0;
  let soundWanted = Boolean(Audio) && (Date.now() >= midnight || !saved.armed);
  let context = null;
  let audioReady = null;
  let playing = null;

  $("mapLink").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
  collection.mount($("chronburgCollection"), exam);

  function readState() {
    try {
      const stored = preview ? null : JSON.parse(localStorage.getItem(storageKey));
      return {armed: stored?.armed === true, seen: stored?.seen === true};
    } catch { return {armed: false, seen: false}; }
  }

  function storeState() {
    if (preview) return;
    try { localStorage.setItem(storageKey, JSON.stringify({armed, seen})); }
    catch { /* The ceremony still works when storage is disabled. */ }
  }

  function syncSound() {
    sound.hidden = !Audio;
    sound.textContent = soundWanted ? "Выключить звук" : "Включить звук";
    sound.setAttribute("aria-pressed", String(soundWanted));
  }

  function applyPhase(next) {
    if (phase === next) return;
    phase = next;
    render();
  }

  function render() {
    const status = $("finalStatus");
    const waiting = phase === "waiting";
    const ready = phase === "ready";
    const performing = phase === "playing";
    const finished = phase === "finished";
    scene.dataset.phase = phase;
    scene.classList.toggle("is-armed", waiting && armed);
    $("finalControls").hidden = phase === "locked";
    $("countdownPanel").hidden = !waiting;
    $("strikeCount").hidden = !performing;
    $("finalStory").hidden = !waiting && !ready;
    $("finalGreeting").hidden = !finished;
    sceneHeart.hidden = !(waiting && !armed || ready);
    action.hidden = performing || waiting && armed;
    status.dataset.status = finished ? "success" : "";
    if (phase === "locked") status.textContent = "Эпилог откроется 31 декабря по Москве.";
    if (waiting) status.textContent = armed ? "Сердце времени ждёт полуночи." : "Запусти Сердце времени перед боем часов.";
    if (ready) status.textContent = preview ? "В предпросмотре бой часов можно запустить сразу." : "Первый новогодний бой часов можно посмотреть целиком.";
    if (performing) status.textContent = "Полночь. Башенные часы бьют двенадцать.";
    if (finished) status.textContent = "Хронбург встретил Новый год.";
    action.textContent = ready ? "Смотреть финал" : finished ? "Повторить бой часов" : "Запустить Сердце времени";
    sceneHeart.setAttribute("aria-label", action.textContent);
    syncSound();

    const image = $("finalPicture");
    image.setAttribute("aria-hidden", String(!finished));
    $("finalBefore").setAttribute("aria-hidden", String(finished));
    if (phase !== "locked" && !image.hasAttribute("src")) image.src = finalArtwork;
  }

  function setupSound() {
    if (!soundWanted || !Audio) return;
    try {
      context ??= new Audio();
      if (!audioReady) {
        audioReady = fetch(bellFile).then(response => {
          if (!response.ok) throw new Error("Chimes unavailable");
          return response.arrayBuffer();
        }).then(bytes => context.decodeAudioData(bytes)).catch(() => {
          audioReady = null;
          muteChimes();
          return null;
        });
      }
      context.resume().then(playChimes).catch(muteChimes);
    } catch { muteChimes(); }
  }

  function muteChimes() {
    soundWanted = false;
    stopChimes();
    syncSound();
  }

  async function playChimes() {
    if (!soundWanted || !audioReady || phase !== "playing" || playing) return;
    const run = startedAt;
    const recording = await audioReady;
    if (!recording || run !== startedAt || phase !== "playing" || !soundWanted || playing || context.state !== "running") return;
    const offset = Math.max(0, (Date.now() - startedAt) / 1000);
    if (offset >= recording.duration) return;
    const source = context.createBufferSource();
    source.buffer = recording;
    source.connect(context.destination);
    source.onended = () => {
      if (playing === source) playing = null;
      source.disconnect();
    };
    source.start(0, offset);
    playing = source;
  }

  function stopChimes() {
    if (!playing) return;
    const source = playing;
    playing = null;
    source.stop();
  }

  function startCeremony(origin, direct) {
    if (!direct && !context) muteChimes();
    if (direct) setupSound();
    stopChimes();
    startedAt = origin;
    applyPhase("playing");
    tick();
    playChimes();
    if (direct && Audio) sound.focus({preventScroll: true});
  }

  function countTime(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const clock = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
    return clock.map(value => String(value).padStart(2, "0")).join(":");
  }

  function tick() {
    const now = Date.now();
    if (phase === "playing") {
      const elapsed = Math.max(0, now - startedAt);
      if (elapsed < duration) {
        const strike = Math.min(strikes, Math.floor(elapsed / period) + 1);
        const text = "Удар " + strike + " из " + strikes;
        if ($("strikeCount").textContent !== text) $("strikeCount").textContent = text;
      } else {
        seen = true;
        storeState();
        applyPhase("finished");
      }
      return;
    }
    if (phase === "finished") return;
    if (preview) {
      applyPhase("ready");
    } else if (now < openDate) {
      applyPhase("locked");
    } else if (now < midnight) {
      applyPhase("waiting");
      const time = countTime(midnight - now);
      if ($("finalCountdown").textContent !== time) $("finalCountdown").textContent = time;
    } else if (phase === "waiting" && now - midnight < duration) {
      startCeremony(midnight, false);
    } else {
      applyPhase(seen ? "finished" : "ready");
    }
  }

  function activate() {
    tick();
    if (phase === "waiting" && !armed) {
      armed = true;
      storeState();
      setupSound();
      render();
      if (Audio) sound.focus({preventScroll: true});
    } else if (phase === "ready" || phase === "finished") {
      startCeremony(Date.now(), true);
    }
  }

  for (const button of [sceneHeart, action]) button.addEventListener("click", activate);
  sound.addEventListener("click", () => {
    if (soundWanted) muteChimes();
    else {
      soundWanted = true;
      syncSound();
      setupSound();
    }
  });

  async function drawCertificate() {
    const canvas = document.createElement("canvas");
    canvas.width = 1400;
    canvas.height = 940;
    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    const ink = "#132b41";
    const gold = "#c89250";
    const paper = ctx.createLinearGradient(0, 0, width, height);
    paper.addColorStop(0, "#fff1cd");
    paper.addColorStop(1, "#e4c998");
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, width, height);

    const image = $("finalPicture");
    try {
      await image.decode();
      const cut = Math.floor(image.naturalHeight * .64);
      ctx.drawImage(image, 0, 0, image.naturalWidth, cut, 0, 0, width, 390);
    } catch { /* The certificate remains legible without the illustration. */ }

    const shade = ctx.createLinearGradient(0, 50, 0, 382);
    shade.addColorStop(0, "#10213628");
    shade.addColorStop(1, "#102136c9");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, 390);
    ctx.fillStyle = paper;
    ctx.fillRect(42, 375, width - 84, height - 418);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(29, 29, width - 58, height - 58);
    ctx.strokeRect(57, 392, width - 114, height - 449);
    ctx.textAlign = "center";

    ctx.fillStyle = "#fff1ce";
    ctx.font = "700 50px Georgia, serif";
    ctx.fillText("Хронбург", width / 2, 281);
    ctx.font = "600 25px system-ui, sans-serif";
    ctx.fillText("Новогодний адвент-квест", width / 2, 325);
    ctx.fillStyle = ink;
    ctx.font = "600 24px system-ui, sans-serif";
    ctx.fillText("СЕРТИФИКАТ УЧАСТНИКА", width / 2, 466);
    ctx.font = "700 63px Georgia, serif";
    ctx.fillText("Хранитель Нового года", width / 2, 555, 1130);
    const name = $("certificateName").value.trim().replace(/\s+/g, " ") || "Участнику квеста";
    ctx.font = "600 41px Georgia, serif";
    ctx.fillText(name, width / 2, 646, 1090);
    ctx.strokeStyle = "#99784d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(290, 665);
    ctx.lineTo(width - 290, 665);
    ctx.stroke();

    const track = exam === "ege" ? "Профильный ЕГЭ" : "ОГЭ";
    const completed = collection.earned(exam).size;
    ctx.font = "600 27px system-ui, sans-serif";
    ctx.fillText(track + " · Пройдено испытаний " + completed + " из 24", width / 2, 746, 1130);
    ctx.font = "25px Georgia, serif";
    ctx.fillText("Декабрь 2026 · Хронбург", width / 2, 820);
    return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  }

  $("certificateForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = $("saveCertificate");
    if (phase !== "finished" || button.disabled) return;
    button.disabled = true;
    try {
      const file = await drawCertificate();
      if (!file) throw new Error("Certificate image unavailable");
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "chronburg-keeper-2026.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      $("certificateStatus").textContent = "Сертификат готов к скачиванию.";
    } catch {
      $("certificateStatus").textContent = "Не удалось подготовить сертификат. Попробуй ещё раз.";
    } finally { button.disabled = false; }
  });

  tick();
  setInterval(tick, 160);
  window.addEventListener("pageshow", tick);
  window.addEventListener("pagehide", stopChimes);
})();
