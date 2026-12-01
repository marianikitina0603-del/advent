"use strict";

(function () {
  const cards = [
    {
      name: "Письмо от почтальона",
      image: "assets/locations/day25_card_postman.webp",
      description: "Новогодняя открытка с почтальоном-снеговиком и зайчатами",
      message: "Первый мешок праздничной почты доставлен! Даже зайчата прислали поздравление. Пусть и в твоём ящике чаще появляются добрые вести."
    },
    {
      name: "Письмо от Снегурочки",
      image: "assets/locations/day25_card_snegurochka.webp",
      description: "Снегурочка и лесные зверята наряжают ёлку",
      message: "У нас в лесу уже наряжена ёлка. Белка повесила звезду, а медвежонок принёс угощение. Желаю тебе таких же тёплых встреч!"
    },
    {
      name: "Письмо от лесных друзей",
      image: "assets/locations/day25_card_friends.webp",
      description: "Снеговик, белка и лесные друзья на заснеженной поляне",
      message: "Мы собрались на снежной поляне и услышали, как снова бьют часы Хронбурга. Пусть в новом году у тебя будет много поводов собраться с друзьями!"
    }
  ];
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const exam = query.get("exam") === "ege" ? "ege" : "oge";
  const storageKey = "chronburg:2026:post25:v1";
  const envelopes = [...$("letters").querySelectorAll("button")];
  const greetings = [...document.querySelectorAll('input[name="greeting"]')];
  const saveCard = $("saveCard");
  let state = load();
  let open = false;
  let saving = false;

  $("mapLink").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
  window.ChronburgCollection.mount($("chronburgCollection"), exam);

  function validCard(index) {
    return Number.isInteger(index) && index >= 0 && index < cards.length;
  }

  function load() {
    try {
      const saved = preview ? null : JSON.parse(localStorage.getItem(storageKey));
      const read = Array.isArray(saved?.read) ? [...new Set(saved.read.filter(validCard))] : [];
      const selected = read.includes(saved?.selected) ? saved.selected : null;
      const greeting = greetings.some(option => option.value === saved?.greeting) ? saved.greeting : null;
      return {read, selected, greeting};
    } catch { return {read: [], selected: null, greeting: null}; }
  }

  function save() {
    if (preview) return;
    try { localStorage.setItem(storageKey, JSON.stringify(state)); }
    catch { /* Continue the current session when storage is disabled. */ }
  }

  function render() {
    const card = cards[state.selected];
    $("letters").hidden = !open;
    $("story").hidden = !open;
    $("openLetter").hidden = !open || !card;
    $("postStatus").textContent = !open ? "Праздничная почта откроется 25 декабря по Москве." :
      state.read.length === 0 ? "Открой любой из трёх конвертов." :
      "Открыто " + state.read.length + " из " + cards.length + " писем.";
    if (!open) return;
    for (const [index, envelope] of envelopes.entries()) {
      envelope.classList.toggle("is-read", state.read.includes(index));
      envelope.setAttribute("aria-pressed", String(state.selected === index));
      envelope.setAttribute("aria-label", cards[index].name + (state.read.includes(index) ? ", прочитано" : ""));
    }
    if (!card) return;
    const image = $("postcard");
    if (image.getAttribute("src") !== card.image) image.src = card.image;
    image.alt = card.description;
    $("letterTitle").textContent = card.name;
    $("letterText").textContent = card.message;
    for (const greeting of greetings) greeting.checked = greeting.value === state.greeting;
    saveCard.disabled = !state.greeting || saving;
  }

  function isReleased() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    const value = type => parts.find(part => part.type === type).value;
    return value("year") + "-" + value("month") + "-" + value("day") >= "2026-12-25";
  }

  function refreshDate() {
    const available = preview || isReleased();
    if (open !== available) {
      open = available;
      render();
    }
  }

  for (const [index, envelope] of envelopes.entries()) {
    envelope.addEventListener("click", () => {
      refreshDate();
      if (!open) return;
      state.selected = index;
      if (!state.read.includes(index)) state.read.push(index);
      save();
      $("cardStatus").textContent = "";
      render();
      $("letterTitle").focus({preventScroll: true});
      $("openLetter").scrollIntoView({block: "start"});
    });
  }

  for (const greeting of greetings) {
    greeting.addEventListener("change", () => {
      if (!open) return;
      state.greeting = greeting.value;
      $("cardStatus").textContent = "";
      save();
      render();
    });
  }

  function drawCard(image, greeting) {
    const canvas = document.createElement("canvas");
    const width = image.naturalWidth;
    const artHeight = image.naturalHeight;
    const fontSize = Math.round(width * .038);
    const padding = Math.round(width * .059);
    const lineHeight = Math.round(fontSize * 1.38);
    const font = "600 " + fontSize + "px Georgia, serif";
    canvas.width = width;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Cannot draw postcard");
    ctx.font = font;
    const lines = [];
    let line = "";
    for (const word of greeting.split(" ")) {
      const next = line ? line + " " + word : word;
      if (line && ctx.measureText(next).width > width - 2 * padding) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
    canvas.height = artHeight + 2 * padding + lineHeight * lines.length;
    ctx.drawImage(image, 0, 0);
    ctx.fillStyle = "#f7e9cc";
    ctx.fillRect(0, artHeight, width, canvas.height - artHeight);
    const edge = Math.round(padding / 3);
    ctx.strokeStyle = "#ba9462";
    ctx.lineWidth = 2;
    ctx.strokeRect(edge, artHeight + edge, width - 2 * edge, canvas.height - artHeight - 2 * edge);
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#5b2b35";
    for (const [index, text] of lines.entries()) ctx.fillText(text, width / 2, artHeight + padding + index * lineHeight);
    return canvas;
  }

  saveCard.addEventListener("click", async () => {
    refreshDate();
    const card = cards[state.selected];
    const choice = greetings.find(option => option.value === state.greeting);
    if (!open || !card || !choice || saving) return;
    saving = true;
    saveCard.disabled = true;
    $("cardStatus").textContent = "Готовим открытку…";
    try {
      const image = new Image();
      image.src = card.image;
      await image.decode();
      const drawing = drawCard(image, choice.nextElementSibling.textContent.trim());
      const file = await new Promise(resolve => drawing.toBlob(resolve, "image/png"));
      if (!file) throw new Error("Cannot export postcard");
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "chronburg-postcard-" + (cards.indexOf(card) + 1) + ".png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      $("cardStatus").textContent = "Открытка готова к скачиванию.";
    } catch {
      $("cardStatus").textContent = "Открытку не удалось подготовить. Попробуй скачать ещё раз.";
    } finally {
      saving = false;
      render();
    }
  });

  refreshDate();
  window.addEventListener("pageshow", refreshDate);
  setInterval(refreshDate, 30000);
})();
