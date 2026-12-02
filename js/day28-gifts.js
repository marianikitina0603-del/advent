"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const preview = query.get("preview") === "1";
  const exam = query.get("exam") === "ege" ? "ege" : "oge";
  const moscowDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const storageKey = "chronburg:2026:gifts28:v1";
  const letters = {
    marta: {
      sender: "Марты",
      title: "Письмо из пекарни",
      text: "Помнишь тот день, когда у меня остановилась печь? Мы успели испечь весь праздничный заказ, и с тех пор пекарня пахнет корицей. Сегодня я отложила для тебя самые румяные пряники. Спасибо за помощь!",
      signature: "Твоя Марта",
      inside: "пряники с корицей",
      portrait: "assets/locations/day28_marta_portrait.webp",
      openImage: "assets/locations/day28_marta_open.webp"
    },
    finn: {
      sender: "Финна",
      title: "Письмо с ярмарки",
      text: "Спасибо, что помог мне вернуть подарки и добраться до вершины столба. Теперь на ярмарке я всем рассказываю, как мы вытаскивали коробки из сугробов. Повесь этот колокольчик у двери — пусть звенит, когда приходят друзья.",
      signature: "Твой друг Финн",
      inside: "латунный колокольчик на ленте",
      portrait: "assets/locations/day28_finn_portrait.webp",
      openImage: "assets/locations/day28_finn_open.webp"
    },
    clockmaker: {
      sender: "часовщика",
      title: "Письмо от часовщика",
      text: "Когда мы открыли сейф, я услышал, как снова заработал маленький механизм внутри. Я сделал для тебя латунную звёздочку из обрезка старой часовой пластины. Спасибо, что помог вернуть городу его время.",
      signature: "Часовщик Хронбурга",
      inside: "латунная звезда-подвеска",
      portrait: "assets/locations/day28_clockmaker_portrait.webp",
      openImage: "assets/locations/day28_clockmaker_open.webp"
    }
  };
  const gifts = [...$("gifts").querySelectorAll(".gift-box")];
  const status = $("giftsStatus");
  const letter = $("giftLetter");
  const state = readProgress();
  let available = null;

  $("mapLink").href = "index.html?exam=" + exam + (preview ? "&preview=1" : "");
  window.ChronburgCollection.mount($("chronburgCollection"), exam);

  function readProgress() {
    try {
      const saved = preview ? null : JSON.parse(localStorage.getItem(storageKey));
      const opened = new Set(Array.isArray(saved?.opened)
        ? saved.opened.filter(id => typeof id === "string" && Object.hasOwn(letters, id))
        : []);
      return {opened, selected: opened.has(saved?.selected) ? saved.selected : null};
    } catch {
      return {opened: new Set(), selected: null};
    }
  }

  function storeProgress() {
    if (preview) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        opened: [...state.opened],
        selected: state.selected
      }));
    } catch { /* Continue opening gifts when local storage is unavailable. */ }
  }

  function refreshDate() {
    const parts = Object.fromEntries(moscowDate.formatToParts(new Date()).map(({type, value}) => [type, value]));
    const released = preview || [parts.year, parts.month, parts.day].join("-") >= "2026-12-28";
    if (available === released) return;
    available = released;
    render();
  }

  function render() {
    $("gifts").hidden = !available;
    $("giftStory").hidden = !available;
    letter.hidden = !available || !state.selected;
    const complete = available && state.opened.size === gifts.length;
    status.dataset.status = complete ? "success" : "";
    status.textContent = !available ? "Подарки появятся 28 декабря по Москве."
      : complete ? "Открыты все три подарка. Письма можно перечитать."
      : "Открыто " + state.opened.size + " из " + gifts.length + " подарков.";
    if (!available) return;

    for (const gift of gifts) {
      const id = gift.dataset.gift;
      const {sender, openImage} = letters[id];
      const isOpen = state.opened.has(id);
      gift.classList.toggle("is-open", isOpen);
      gift.setAttribute("aria-pressed", String(state.selected === id));
      gift.setAttribute("aria-label", isOpen ? "Перечитать письмо от " + sender : "Открыть подарок от " + sender);
      const artwork = gift.querySelector("img");
      if (isOpen && artwork.getAttribute("src") !== openImage) artwork.src = openImage;
    }
    if (!state.selected) return;
    const details = letters[state.selected];
    letter.dataset.gift = state.selected;
    $("giftLetterTitle").textContent = details.title;
    $("giftLetterText").textContent = details.text;
    $("giftSignature").textContent = details.signature;
    $("giftInside").textContent = details.inside;
    const portrait = $("giftPortrait");
    if (portrait.getAttribute("src") !== details.portrait) portrait.src = details.portrait;
  }

  for (const gift of gifts) {
    gift.addEventListener("click", () => {
      refreshDate();
      if (!available) return;
      const id = gift.dataset.gift;
      if (!state.opened.has(id)) gift.classList.add("is-opening");
      state.selected = id;
      state.opened.add(id);
      storeProgress();
      render();
      const heading = $("giftLetterTitle");
      heading.focus({preventScroll: true});
      heading.scrollIntoView({block: "nearest"});
    });
  }

  $("backToGifts").addEventListener("click", () => {
    const next = gifts.find(gift => !state.opened.has(gift.dataset.gift));
    (next || gifts.find(gift => gift.dataset.gift === state.selected)).focus();
  });
  refreshDate();
  window.addEventListener("pageshow", refreshDate);
  setInterval(refreshDate, 30000);
})();
