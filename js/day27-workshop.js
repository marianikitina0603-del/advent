"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const exam = query.get("exam") === "ege" ? "ege" : "oge";
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const collection = window.ChronburgCollection;
  const slots = $("branches");
  const tray = $("toyTray");
  const status = $("workshopStatus");
  const artwork = $("workshopArt");
  const demo = new Set([1, 2, 4, 8, 10, 14, 20, 24]);
  const toyButtons = new Map();
  const pinButtons = new Map();
  let layout = collection.treeLayout(exam);
  let placements = [];
  let toys = new Map();
  let selected = null;
  let available = null;
  let tree = null;
  let dragging = false;

  $("mapLink").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");

  function setStatus(message, success = false) {
    status.dataset.status = success ? "success" : "";
    status.textContent = message;
  }

  function refreshDate() {
    const parts = Object.fromEntries(date.formatToParts(new Date()).map(({type, value}) => [type, value]));
    const released = preview || [parts.year, parts.month, parts.day].join("-") >= "2026-12-27";
    if (available === released) return;
    available = released;
    for (const id of ["treeZone", "turnControls", "workshopStory", "workshopSide"]) {
      $(id).hidden = !released;
    }
    if (!released) {
      selected = null;
      renderPins();
      setStatus("Мастерская откроется 27 декабря по Москве.");
      return;
    }
    const earned = collection.earned(exam);
    const items = collection.ornaments(preview && !earned.size ? demo : earned);
    toys = new Map(items.map(item => [item.day, item]));
    buildTray(items);
    $("trayTitle").textContent = preview && !earned.size ? "Игрушки для предпросмотра" : "Твои игрушки";
    $("trayHelp").textContent = items.length
      ? "Выбери игрушку, затем коснись нужной ветки. Занятые игрушки поменяются местами."
      : "Пройди любой день основного квеста, чтобы получить первую игрушку.";
    if (tree) showArrangement();
    if (items.length) setStatus("Выбери украшение, чтобы переставить его на ёлке.");
    else setStatus("Ёлку уже можно поворачивать. Собранные игрушки появятся здесь.");
  }

  function buildTray(items) {
    toyButtons.clear();
    tray.replaceChildren();
    for (const item of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "workshop-toy";
      button.setAttribute("aria-pressed", "false");
      button.disabled = !tree;
      button.draggable = true;
      button.dataset.day = String(item.day);
      const image = new Image();
      image.src = item.file;
      image.alt = "";
      image.decoding = "async";
      image.draggable = false;
      const title = document.createElement("span");
      title.textContent = item.name;
      button.append(image, title);
      button.addEventListener("click", () => select(selected === item.day ? null : item.day));
      button.addEventListener("dragstart", event => {
        if (!tree || !available) {
          event.preventDefault();
          return;
        }
        dragging = true;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(item.day));
        select(item.day);
      });
      button.addEventListener("dragend", () => {
        dragging = false;
        for (const pin of pinButtons.values()) pin.classList.remove("is-drop-target");
      });
      toyButtons.set(item.day, button);
      tray.append(button);
    }
  }

  function select(day) {
    if (!available) return;
    if (!tree) {
      setStatus("Подожди, пока ёлка загрузится.");
      return;
    }
    selected = day;
    for (const [number, button] of toyButtons) {
      button.setAttribute("aria-pressed", String(number === selected));
    }
    renderPins();
    setStatus(day
      ? "Выбрано украшение «" + toys.get(day).name + "». Укажи ветку на ёлке."
      : "Выбери украшение, чтобы переставить его на ёлке.");
  }

  function renderPins() {
    slots.hidden = !available || selected === null;
    if (slots.hidden) return;
    for (const {slot, x, y, front} of placements) {
      const pin = pinButtons.get(slot);
      const occupied = toys.get(layout[slot - 1]);
      pin.style.left = x * 100 + "%";
      pin.style.top = y * 100 + "%";
      pin.hidden = !front;
      pin.classList.toggle("is-occupied", Boolean(occupied));
      const label = "Ветка " + slot + (occupied ? " · " + occupied.name : " · свободна");
      pin.setAttribute("aria-label", label);
      pin.title = label;
    }
  }

  function showArrangement() {
    tree.setOrnaments([...toys.values()].map(item => ({...item, slot: layout.indexOf(item.day) + 1})));
    renderPins();
  }

  function place(slot) {
    if (!available || !tree || !toys.has(selected)) return;
    const source = layout.indexOf(selected);
    const target = slot - 1;
    if (source === target) return;
    const other = toys.get(layout[target]);
    [layout[source], layout[target]] = [layout[target], layout[source]];
    const saved = preview || collection.saveTreeLayout(exam, layout);
    showArrangement();
    const message = other
      ? "Игрушки «" + toys.get(selected).name + "» и «" + other.name + "» поменялись местами."
      : "Игрушка «" + toys.get(selected).name + "» перевешена.";
    setStatus(message + (saved ? "" : " Сохранение на устройстве недоступно."), saved);
  }

  for (const index of layout.keys()) {
    const slot = index + 1;
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "workshop-pin";
    pin.dataset.slot = String(slot);
    pin.hidden = true;
    pin.addEventListener("click", () => place(slot));
    pin.addEventListener("dragover", event => {
      if (!dragging) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      pin.classList.add("is-drop-target");
    });
    pin.addEventListener("dragleave", () => pin.classList.remove("is-drop-target"));
    pin.addEventListener("drop", event => {
      if (!dragging) return;
      event.preventDefault();
      pin.classList.remove("is-drop-target");
      place(slot);
    });
    pinButtons.set(slot, pin);
    slots.append(pin);
  }
  slots.addEventListener("keydown", event => {
    if (event.key === "Escape" && selected !== null) {
      const previous = toyButtons.get(selected);
      select(null);
      previous.focus();
    }
  });

  function refreshSavedLayout() {
    if (preview || !tree || !available) return;
    layout = collection.treeLayout(exam);
    showArrangement();
  }

  Promise.all([import("./chronburg-tree.js?v=2"), artwork.decode()]).then(([{mountTree}]) => {
    tree = mountTree($("workshopTree"), artwork, {
      controlsHost: $("turnControls"),
      onBranches: positions => {
        placements = positions;
        renderPins();
      }
    });
    if (tree) {
      for (const button of toyButtons.values()) button.disabled = false;
      showArrangement();
    } else if (available) {
      setStatus("Не удалось открыть ёлку. Обнови страницу.");
    }
  }).catch(() => {
    if (available) setStatus("Не удалось открыть ёлку. Обнови страницу.");
  });
  refreshDate();
  window.addEventListener("pageshow", () => {
    refreshDate();
    refreshSavedLayout();
  });
  window.addEventListener("storage", refreshSavedLayout);
  setInterval(refreshDate, 30000);
})();
