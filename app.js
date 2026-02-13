// ============================================================
//  KPSS Tarih Flashcards - app.js
// ============================================================
//
//  YENİ KATEGORİ EKLEMEK İÇİN:
//  1. data/ klasörüne yeni JSON dosyanı at
//     Format: { "name": "Kategori Adı", "topics": { "Konu1": [{q,a},...], "Konu2": [...] } }
//
//  2. Aşağıdaki CATEGORIES dizisine yeni satır ekle:
//
//  ┌─────────────────────────────────────────────────────────┐

const CATEGORIES = [
  "data/islam-oncesi.json",
  "data/turk-islam.json",
  "data/osmanli.json",
  "data/osmanli-yeni.json",
  "data/osmanli-kurulus-yeni.json",
  "data/kultur-uygarlik-yeni.json",
  // "data/yeni-kategori.json",   ← böyle ekle, bu kadar!
];

//  └─────────────────────────────────────────────────────────┘
//
//  JSON FORMATI ÖRNEĞİ (data/ornek.json):
//  {
//    "name": "İnkılap Tarihi",
//    "topics": {
//      "Kurtuluş Savaşı": [
//        { "q": "Soru metni?", "a": "Cevap metni" },
//        { "q": "Başka soru?", "a": "Başka cevap" }
//      ],
//      "Atatürk İlkeleri": [
//        { "q": "...", "a": "..." }
//      ]
//    }
//  }
//
//  CSV'den JSON'a çevirmek için:
//  Her satır: soru,cevap  →  { "q": "soru", "a": "cevap" }
// ============================================================

// DOM helper
const $ = (s) => document.querySelector(s);

// Screens
const screens = {
  main: $("#main"),
  study: $("#study"),
  result: $("#result"),
};

function showScreen(id) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[id].classList.add("active");
}

// ===== STATE =====
let DATA = {}; // { categoryName: { topics: {...} } }
let activeCat = "";
let cards = [];
let allCards = [];
let idx = 0;
let know = 0;
let dont = 0;
let wrongCards = [];
let currentTopic = "";

// ===== LOAD DATA =====
async function loadData() {
  const promises = CATEGORIES.map((url) =>
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`${url} yüklenemedi`);
        return r.json();
      })
      .catch((err) => {
        console.warn(err);
        return null;
      })
  );

  const results = await Promise.all(promises);
  results.forEach((data) => {
    if (data && data.name && data.topics) {
      DATA[data.name] = data.topics;
    }
  });

  // Toplam kart sayısı
  let totalCards = 0;
  let totalTopics = 0;
  Object.values(DATA).forEach((topics) => {
    totalTopics += Object.keys(topics).length;
    Object.values(topics).forEach((arr) => (totalCards += arr.length));
  });

  $(".main-sub").textContent = `${totalCards} kart · ${totalTopics} konu · ${Object.keys(DATA).length} kategori`;

  buildTabs();
}

// ===== BUILD TABS =====
function buildTabs() {
  const tabsEl = $("#tabs");
  tabsEl.innerHTML = "";
  const catNames = Object.keys(DATA);

  if (catNames.length === 0) {
    tabsEl.innerHTML = '<div style="color:var(--red);padding:1rem">Veri yüklenemedi!</div>';
    return;
  }

  activeCat = catNames[0];

  catNames.forEach((cat, i) => {
    const total = Object.values(DATA[cat]).reduce((s, arr) => s + arr.length, 0);
    const btn = document.createElement("button");
    btn.className = "tab" + (i === 0 ? " active" : "");
    btn.innerHTML = `<span class="tab-count">${total}</span>${cat}`;
    btn.onclick = () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
      activeCat = cat;
      renderTopics();
    };
    tabsEl.appendChild(btn);
  });

  renderTopics();
}

// ===== RENDER TOPICS =====
function renderTopics() {
  const list = $("#topicList");
  list.innerHTML = "";
  const topics = DATA[activeCat];
  const topicNames = Object.keys(topics);

  topicNames.forEach((name, i) => {
    const card = document.createElement("div");
    card.className = "topic-card";
    card.style.animationDelay = i * 0.03 + "s";
    card.innerHTML = `
      <div class="topic-num">${i + 1}</div>
      <div class="topic-info">
        <div class="topic-name">${name}</div>
        <div class="topic-count">${topics[name].length} kart</div>
      </div>
      <div class="topic-arrow">→</div>`;
    card.onclick = () => startStudy(name, topics[name]);
    list.appendChild(card);
  });

  const catTotal = Object.values(topics).reduce((s, arr) => s + arr.length, 0);
  $("#btnAll").textContent = `Tümünü Çalış (${catTotal} kart)`;
  $("#btnAll").onclick = () => {
    const all = [];
    topicNames.forEach((t) => topics[t].forEach((c) => all.push(c)));
    startStudy(activeCat + " - Tümü", all);
  };
}

// ===== SHUFFLE =====
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ===== STUDY =====
function startStudy(topic, cardList) {
  currentTopic = topic;
  allCards = [...cardList];
  cards = shuffle([...cardList]);
  idx = 0;
  know = 0;
  dont = 0;
  wrongCards = [];
  $("#studyTopic").textContent = topic;
  updateCard();
  showScreen("study");
}

function updateCard() {
  if (idx >= cards.length) {
    showResult();
    return;
  }
  const c = cards[idx];
  $("#qText").textContent = c.q;
  $("#aText").textContent = c.a;
  $("#cardInner").classList.remove("flipped");
  $("#studyCounter").textContent = idx + 1 + " / " + cards.length;
  $("#progFill").style.width = (idx / cards.length) * 100 + "%";
  $("#sKnow").textContent = "✓ " + know;
  $("#sDont").textContent = "✗ " + dont;
  $("#sLeft").textContent = "Kalan: " + (cards.length - idx);
}

function markKnow() {
  know++;
  idx++;
  updateCard();
}
function markDont() {
  dont++;
  wrongCards.push(cards[idx]);
  idx++;
  updateCard();
}

// ===== RESULT =====
function showResult() {
  $("#progFill").style.width = "100%";
  const pct = Math.round((know / (know + dont)) * 100) || 0;
  $("#resTitle").textContent =
    pct >= 80 ? "Harikasın! 🔥" : pct >= 50 ? "Fena Değil!" : "Biraz Daha Çalış!";
  $("#rKnow").textContent = know;
  $("#rDont").textContent = dont;
  $("#btnRW").style.display = wrongCards.length > 0 ? "block" : "none";
  showScreen("result");
}

// ===== EVENT LISTENERS =====

// Card flip
$("#cardCont").onclick = () => $("#cardInner").classList.toggle("flipped");

// Swipe
let sx = 0,
  swiping = false;
$("#cardCont").addEventListener(
  "touchstart",
  (e) => {
    sx = e.touches[0].clientX;
    swiping = true;
  },
  { passive: true }
);
$("#cardCont").addEventListener(
  "touchmove",
  (e) => {
    if (!swiping) return;
    const dx = e.touches[0].clientX - sx;
    if (Math.abs(dx) > 10) {
      $("#cardCont").style.transform = `translateX(${dx * 0.5}px) rotate(${dx * 0.03}deg)`;
      $("#cardCont").style.opacity = Math.max(0.5, 1 - Math.abs(dx) / 400);
    }
  },
  { passive: true }
);
$("#cardCont").addEventListener("touchend", (e) => {
  if (!swiping) return;
  swiping = false;
  const dx = e.changedTouches[0].clientX - sx;
  if (dx > 80) markKnow();
  else if (dx < -80) markDont();
  $("#cardCont").style.transform = "";
  $("#cardCont").style.opacity = "";
});

// Buttons
$("#btnKnow").onclick = markKnow;
$("#btnDont").onclick = markDont;
$("#btnShuf").onclick = () => {
  const r = cards.slice(idx);
  shuffle(r);
  cards = [...cards.slice(0, idx), ...r];
  updateCard();
};
$("#btnBack").onclick = () => showScreen("main");
$("#btnRetry").onclick = () => startStudy(currentTopic, allCards);
$("#btnRW").onclick = () => startStudy(currentTopic + " (Tekrar)", wrongCards);
$("#btnHome").onclick = () => showScreen("main");

// Keyboard
document.addEventListener("keydown", (e) => {
  if (screens.study.classList.contains("active")) {
    if (e.code === "Space") {
      e.preventDefault();
      $("#cardInner").classList.toggle("flipped");
    }
    if (e.code === "ArrowRight") markKnow();
    if (e.code === "ArrowLeft") markDont();
  }
});

// ===== INIT =====
loadData();
