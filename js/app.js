/* =========================================================
   ALPHA SHOP 266DEV — site logic
   Все товары, цены и промокоды — в объекте CONFIG ниже.
   ========================================================= */

const CONFIG = {
  discord: "https://discord.gg/NtKxUTTyHq",

  durations: {
    30: { label: "30 дней", period: "30 дней" },
    90: { label: "90 дней", period: "90 дней" },
    forever: { label: "Навсегда", period: "навсегда" },
  },

  promos: {
    ALPHA10: 10,
    SNOW15: 15,
  },

  tiers: [
    {
      id: "alpha",
      tag: "01 · старт",
      name: "ALPHA",
      desc: "Стартовый набор и базовые команды.",
      prices: { 30: 149, 90: 349, forever: 899 },
      features: [
        "Цветной ник в чате",
        "/kit alpha раз в 24 часа",
        "Команды /remove и /recycle",
        "1 кейс «Ледяной»",
        "Роль в Discord",
      ],
    },
    {
      id: "prime",
      tag: "02 · популярный",
      name: "PRIME",
      desc: "Пропуск очереди и комфорт на вайпе.",
      popular: true,
      prices: { 30: 349, 90: 849, forever: 1990 },
      features: [
        "Всё из ALPHA",
        "Пропуск очереди на сервер",
        "/kit prime раз в 24 часа",
        "Команды /skin и /trade",
        "3 кейса «Ледяной»",
      ],
    },
    {
      id: "elite",
      tag: "03 · продвинутый",
      name: "ELITE",
      desc: "Закрытые ивенты и собственный префикс.",
      prices: { 30: 699, 90: 1690, forever: 3990 },
      features: [
        "Всё из PRIME",
        "/home: 2 точки телепорта",
        "Доступ к закрытым ивентам",
        "Кастомный префикс в чате",
        "7 кейсов «Ледяной»",
      ],
    },
    {
      id: "omega",
      tag: "04 · максимум",
      name: "OMEGA",
      desc: "Всё сразу плюс личный менеджер.",
      prices: { 30: 1490, 90: 3590, forever: 7990 },
      features: [
        "Всё из ELITE",
        "/home: 5 точек телепорта",
        "Личный ивент под заказ",
        "Кастомный скин на оружие",
        "15 кейсов «Ледяной»",
        "Менеджер 24/7",
      ],
    },
  ],

  extras: [
    {
      id: "prefix",
      icon: "star",
      name: "Кастомный префикс",
      desc: "Личный тег перед ником в чате · 30 дней",
      price: 349,
    },
  ],
};

const STORAGE = {
  orders: "alpha_orders",
  nick: "alpha_nick",
  fx: "alpha_fx",
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const CHECK_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';

const ICONS = {
  ruble:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21V4h5.2a4.2 4.2 0 0 1 0 8.4H8"/><path d="M6.5 14h8"/><path d="M8 17.5h7"/></svg>',
  snowflake:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.5 6.5l17 11M20.5 6.5l-17 11"/><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5"/></svg>',
  shield:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.6-3 7.6-7 10-4-2.4-7-5.4-7-10V6l7-3Z"/><path d="M9 12l2 2 4-4"/></svg>',
  pencil:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="M14 6l4 4"/></svg>',
  house:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4v-9Z"/></svg>',
  star:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.9-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.5l6.1-.9L12 3Z"/></svg>',
};

const root = document.documentElement;
const fx = { snow: null, cursor: null, emblem: null };

let currentDuration = "30";
let checkoutState = null;
let appliedPromo = null;
let lastOrderText = "";
let toastTimer = null;
let lastFocus = null;

/* ---------------- helpers ---------------- */

const formatPrice = (n) => Number(n).toLocaleString("ru-RU");
const escapeHtml = (str) =>
  String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));

function readOrders() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE.orders) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrders(orders) {
  try {
    localStorage.setItem(STORAGE.orders, JSON.stringify(orders));
  } catch {
    /* приватный режим — просто не сохраняем */
  }
}

function toast(message) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2800);
}

/* ---------------- privileges ---------------- */

function tierCard(tier) {
  const price = tier.prices[currentDuration];
  const period = CONFIG.durations[currentDuration].period;
  const btnClass = tier.popular ? "btn-primary" : "btn-ghost";

  return `
    <article class="tier ${tier.popular ? "is-popular" : ""}">
      ${tier.popular ? '<span class="tier-badge">хит</span>' : ""}
      <span class="tier-tag">${escapeHtml(tier.tag)}</span>
      <h3 class="tier-name">${escapeHtml(tier.name)}</h3>
      <p class="tier-desc">${escapeHtml(tier.desc)}</p>
      <div class="tier-price-row">
        <strong class="tier-price">${formatPrice(price)} ₽</strong>
        <span class="tier-period">/ ${escapeHtml(period)}</span>
      </div>
      <ul class="tier-features">
        ${tier.features.map((feature) => `<li>${CHECK_ICON}<span>${escapeHtml(feature)}</span></li>`).join("")}
      </ul>
      <button class="btn ${btnClass} tier-btn" type="button" data-buy-tier="${tier.id}">
        Выбрать ${escapeHtml(tier.name)}
      </button>
    </article>`;
}

function renderTiers() {
  const grid = $("#privilege-grid");
  if (!grid) return;
  grid.innerHTML = CONFIG.tiers.map(tierCard).join("");
}

function setupDuration() {
  $$(".duration-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const value = btn.dataset.duration;
      if (!value || value === currentDuration) return;

      currentDuration = value;
      $$(".duration-btn").forEach((other) => {
        const active = other === btn;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-selected", String(active));
      });
      renderTiers();
    });
  });
}

/* ---------------- extras ---------------- */

function renderExtras() {
  const grid = $("#extras-grid");
  if (!grid) return;

  grid.innerHTML = CONFIG.extras
    .map(
      (item) => `
      <article class="extra">
        <span class="extra-ico" aria-hidden="true">${ICONS[item.icon] || ICONS.star}</span>
        <div class="extra-body">
          <h3 class="extra-name">${escapeHtml(item.name)}</h3>
          <p class="extra-desc">${escapeHtml(item.desc)}</p>
        </div>
        <div class="extra-buy">
          <span class="extra-price">${formatPrice(item.price)} ₽</span>
          <button class="extra-btn" type="button" data-buy-extra="${item.id}">Оформить →</button>
        </div>
      </article>`
    )
    .join("");
}

/* ---------------- checkout ---------------- */

function openCheckout(state) {
  checkoutState = { ...state, price: state.basePrice };

  const modal = $("#checkout");
  const item = $("#order-item");
  const title = $("#checkout-title");
  const form = $("#checkout-form");
  const success = $("#checkout-success");

  appliedPromo = null;
  lastFocus = document.activeElement;

  if (title) title.textContent = state.kind === "tier" ? "Покупка привилегии" : "Покупка товара";
  if (item) {
    $(".order-item-name", item).textContent = state.name;
    $(".order-item-meta", item).textContent = state.meta;
    $(".order-item-price", item).textContent = `${formatPrice(state.basePrice)} ₽`;
  }

  if (form) {
    form.reset();
    const nick = $("#nick");
    try {
      const savedNick = localStorage.getItem(STORAGE.nick);
      if (nick && savedNick) nick.value = savedNick;
    } catch {
      /* ignore */
    }
    clearNickError();
  }

  const promo = $("#promo");
  const promoNote = $("#promo-note");
  if (promo) promo.value = "";
  if (promoNote) {
    promoNote.hidden = true;
    promoNote.textContent = "";
    promoNote.classList.remove("is-ok", "is-err");
  }

  const view = $("#checkout-view");
  if (view) view.hidden = false;
  if (success) success.hidden = true;

  updateTotal();
  if (modal) modal.hidden = false;
  syncScrollLock();

  setTimeout(() => {
    const nick = $("#nick");
    if (nick) nick.focus();
  }, 80);
}

function closeCheckout() {
  const modal = $("#checkout");
  if (modal) modal.hidden = true;
  syncScrollLock();
  if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
}

function currentPrice() {
  if (!checkoutState) return 0;
  const discount = appliedPromo ? appliedPromo.percent : 0;
  return Math.round(checkoutState.basePrice * (1 - discount / 100));
}

function updateTotal() {
  const total = $("#total");
  if (!total) return;
  total.textContent = `${formatPrice(currentPrice())} ₽`;

  const btn = $("#pay-btn");
  if (btn && !btn.classList.contains("is-loading")) {
    btn.textContent = "Отправить заявку в Discord";
  }
}

function clearNickError() {
  const nick = $("#nick");
  const hint = $("#nick-hint");
  if (nick) nick.classList.remove("is-error");
  if (hint) {
    hint.classList.remove("is-error");
    hint.textContent = "3–16 символов: латиница, цифры и _";
  }
}

function setNickError(message) {
  const nick = $("#nick");
  const hint = $("#nick-hint");
  if (nick) nick.classList.add("is-error");
  if (hint) {
    hint.classList.add("is-error");
    hint.textContent = message;
  }
}

function applyPromo() {
  const input = $("#promo");
  const note = $("#promo-note");
  if (!input || !note) return;

  const code = input.value.trim().toUpperCase();
  if (!code) {
    appliedPromo = null;
    note.hidden = true;
    updateTotal();
    return;
  }

  const percent = CONFIG.promos[code];
  if (!percent) {
    appliedPromo = null;
    note.hidden = false;
    note.classList.remove("is-ok");
    note.classList.add("is-err");
    note.textContent = "Промокод не найден или уже не действует";
    updateTotal();
    return;
  }

  appliedPromo = { code, percent };
  note.hidden = false;
  note.classList.remove("is-err");
  note.classList.add("is-ok");
  note.textContent = `Промокод ${code} применён: −${percent}%`;
  updateTotal();
  toast(`Промокод ${code}: скидка ${percent}%`);
}

function makeOrderId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `AS-${out}`;
}

function orderText(order) {
  return [
    `Заявка ${order.id} · ALPHA SHOP 266DEV`,
    order.title,
    `Ник: ${order.nick}`,
    `Сервер: ${order.platform}`,
    `Сумма: ${formatPrice(order.price)} ₽`,
    order.promo ? `Промокод: ${order.promo}` : "",
    "Оплата: временно через Discord",
  ]
    .filter(Boolean)
    .join("\n");
}

function copyToClipboard(text) {
  const fallback = () => {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;top:-1000px;opacity:0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return Promise.resolve(ok);
    } catch {
      return Promise.resolve(false);
    }
  };

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(fallback);
    }
  } catch {
    /* ignore */
  }

  return fallback();
}

function handleSubmit(event) {
  event.preventDefault();
  if (!checkoutState) return;

  const nick = $("#nick");
  const agree = $("#agree");
  const success = $("#checkout-success");
  const view = $("#checkout-view");

  if (!nick) return;
  const nickValue = nick.value.trim();

  if (!/^[A-Za-z0-9_]{3,16}$/.test(nickValue)) {
    setNickError("Ник: 3–16 символов, только латиница, цифры и _");
    nick.focus();
    toast("Проверь ник в игре");
    return;
  }
  clearNickError();

  if (!agree || !agree.checked) {
    toast("Подтверди правила магазина");
    if (agree) agree.focus();
    return;
  }

  if (!success || !view) return;

  const platform = $("#platform") ? $("#platform").value : "266DEV · Rust";
  const price = currentPrice();
  const orderTitle =
    checkoutState.kind === "tier"
      ? `Привилегия ${checkoutState.name} · ${CONFIG.durations[currentDuration].label}`
      : checkoutState.name;

  const order = {
    id: makeOrderId(),
    title: orderTitle,
    meta: `${platform} · Discord`,
    platform,
    price,
    nick: nickValue,
    promo: appliedPromo ? appliedPromo.code : "",
    status: "pending",
    date: Date.now(),
  };

  const orders = readOrders();
  orders.unshift(order);
  saveOrders(orders);
  renderOrders();
  updateOrdersBadge();

  try {
    localStorage.setItem(STORAGE.nick, nickValue);
  } catch {
    /* ignore */
  }

  lastOrderText = orderText(order);

  /* Открываем Discord сразу из обработчика клика — иначе браузер
     заблокирует всплывающее окно. */
  window.open(CONFIG.discord, "_blank", "noopener");
  copyToClipboard(lastOrderText).then((ok) => {
    if (!ok) toast("Скопируй номер заявки и отправь его в Discord");
  });

  const orderId = $("#order-id");
  if (orderId) orderId.textContent = order.id;

  const discordLink = $("#order-discord");
  if (discordLink) discordLink.href = CONFIG.discord;

  view.hidden = true;
  success.hidden = false;

  const copyBtn = $("#copy-order");
  if (copyBtn) setTimeout(() => copyBtn.focus(), 80);

  toast(`Заявка ${order.id} готова — отправь её в Discord`);
}

function syncScrollLock() {
  const modal = $("#checkout");
  const drawer = $("#orders-drawer");
  const open = (modal && !modal.hidden) || (drawer && !drawer.hidden);
  document.body.classList.toggle("no-scroll", Boolean(open));
}

/* ---------------- orders drawer ---------------- */

function renderOrders() {
  const list = $("#orders-list");
  if (!list) return;

  const orders = readOrders();
  if (!orders.length) {
    list.innerHTML = `
      <div class="empty-orders">
        <strong>Заявок пока нет</strong>
        <span>Выбери привилегию — заявка появится здесь и сохранится в этом браузере.</span>
      </div>`;
    return;
  }

  list.innerHTML = orders
    .map((order) => {
      const date = new Date(order.date || Date.now()).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
      const paid = order.status === "paid";
      return `
        <article class="order-card">
          <h3>${escapeHtml(order.title || "Заявка")}</h3>
          <span class="order-status${paid ? "" : " is-pending"}">${paid ? "оплачен" : "ждёт оплаты"}</span>
          <span class="order-meta">${escapeHtml(order.id || "")} · ${escapeHtml(date)}${order.meta ? ` · ${escapeHtml(order.meta)}` : ""}${order.nick ? ` · ${escapeHtml(order.nick)}` : ""}</span>
          <span class="order-sum">${formatPrice(order.price || 0)} ₽</span>
        </article>`;
    })
    .join("");
}

function updateOrdersBadge() {
  const badge = $("#orders-count");
  if (!badge) return;
  const count = readOrders().length;
  badge.textContent = String(count);
  badge.hidden = count === 0;
}

function openDrawer() {
  const drawer = $("#orders-drawer");
  if (!drawer) return;
  lastFocus = document.activeElement;
  drawer.hidden = false;
  renderOrders();
  syncScrollLock();
  const closeBtn = drawer.querySelector("[data-drawer-close]");
  if (closeBtn) setTimeout(() => closeBtn.focus(), 60);
}

function closeDrawer() {
  const drawer = $("#orders-drawer");
  if (!drawer) return;
  drawer.hidden = true;
  syncScrollLock();
  if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
}

function setupOrders() {
  const openBtn = $("#orders-btn");
  const clearBtn = $("#orders-clear");

  if (openBtn) openBtn.addEventListener("click", openDrawer);

  $$("[data-drawer-close]").forEach((el) => el.addEventListener("click", closeDrawer));

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (!readOrders().length) return;
      if (window.confirm("Удалить историю заявок из этого браузера?")) {
        saveOrders([]);
        renderOrders();
        updateOrdersBadge();
        toast("История заявок очищена");
      }
    });
  }
}

/* ---------------- modal wiring ---------------- */

function setupCheckout() {
  const modal = $("#checkout");
  const form = $("#checkout-form");
  const promoBtn = $("#promo-apply");
  const promoInput = $("#promo");
  const nick = $("#nick");

  if (modal) {
    $$("[data-close]", modal).forEach((el) => el.addEventListener("click", closeCheckout));
  }

  if (form) form.addEventListener("submit", handleSubmit);
  if (promoBtn) promoBtn.addEventListener("click", applyPromo);

  const copyBtn = $("#copy-order");
  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      if (!lastOrderText) return;
      copyToClipboard(lastOrderText).then((ok) => {
        toast(ok ? "Текст заявки скопирован" : "Не удалось скопировать — выдели номер вручную");
      });
    });
  }

  if (promoInput) {
    promoInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        applyPromo();
      }
    });
  }

  if (nick) {
    nick.addEventListener("input", () => {
      if (/^[A-Za-z0-9_]{3,16}$/.test(nick.value.trim())) clearNickError();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (modal && !modal.hidden) closeCheckout();
    else if ($("#orders-drawer") && !$("#orders-drawer").hidden) closeDrawer();
  });

  // покупка привилегии
  const privilegeGrid = $("#privilege-grid");
  if (privilegeGrid) {
    privilegeGrid.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-buy-tier]");
      if (!btn) return;
      const tier = CONFIG.tiers.find((item) => item.id === btn.dataset.buyTier);
      if (!tier) return;

      openCheckout({
        kind: "tier",
        id: tier.id,
        name: tier.name,
        meta: `Срок: ${CONFIG.durations[currentDuration].label}`,
        basePrice: tier.prices[currentDuration],
      });
    });
  }

  // покупка доп. товара
  const extrasGrid = $("#extras-grid");
  if (extrasGrid) {
    extrasGrid.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-buy-extra]");
      if (!btn) return;
      const extra = CONFIG.extras.find((item) => item.id === btn.dataset.buyExtra);
      if (!extra) return;

      openCheckout({
        kind: "extra",
        id: extra.id,
        name: extra.name,
        meta: "Разовый товар",
        basePrice: extra.price,
      });
    });
  }
}

/* ---------------- snow ---------------- */

function setupSnow() {
  const canvas = $("#snow");
  if (!canvas) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let flakes = [];
  let raf = null;
  let lastTime = 0;
  let enabled = !root.classList.contains("fx-off");

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const rand = (min, max) => min + Math.random() * (max - min);

  function createFlakes() {
    const count = Math.round(Math.min(340, Math.max(140, (width * height) / 5200)));
    flakes = Array.from({ length: count }, () => {
      const depth = rand(0.35, 1);
      const radius = rand(1, 3.6) * (0.6 + depth * 0.7);
      const roll = Math.random();
      return {
        x: rand(-20, width + 20),
        y: rand(-height, height),
        r: radius,
        depth,
        speed: rand(0.55, 1.7) * (0.5 + depth),
        sway: rand(0.008, 0.03),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.3, 0.9) * (0.5 + depth * 0.6),
        red: roll > 0.9,
        sparkle: radius > 2.2,
      };
    });
  }

  function drawFlake(p, px, py) {
    const a = Math.min(1, p.alpha);
    if (p.r > 1.9) {
      ctx.beginPath();
      ctx.arc(px, py, p.r * 2.6, 0, Math.PI * 2);
      ctx.fillStyle = p.red ? `rgba(255, 90, 105, ${a * 0.1})` : `rgba(220, 240, 255, ${a * 0.1})`;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.red ? `rgba(255, 105, 120, ${a})` : `rgba(255, 255, 255, ${a})`;
    ctx.fill();

    if (p.sparkle) {
      const len = p.r * 2.1;
      ctx.strokeStyle = p.red ? `rgba(255, 130, 140, ${a * 0.4})` : `rgba(225, 243, 255, ${a * 0.42})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(px - len, py);
      ctx.lineTo(px + len, py);
      ctx.moveTo(px, py - len);
      ctx.lineTo(px, py + len);
      ctx.stroke();
    }
  }

  function drawFrame(dt) {
    ctx.clearRect(0, 0, width, height);

    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;

    const shiftX = (pointer.x - width / 2) * 0.016;
    const shiftY = (pointer.y - height / 2) * 0.01;

    for (const p of flakes) {
      p.phase += p.sway * dt * 0.06;
      p.y += p.speed * (dt / 16.667);
      p.x += (Math.sin(p.phase) * 0.4 + 0.12) * (dt / 16.667) * (0.4 + p.depth);

      if (p.y > height + 8) {
        p.y = -8;
        p.x = rand(-20, width + 20);
      }
      if (p.x > width + 14) p.x = -14;
      if (p.x < -14) p.x = width + 14;

      drawFlake(p, p.x + shiftX * p.depth, p.y + shiftY * p.depth);
    }
  }

  function drawStatic() {
    ctx.clearRect(0, 0, width, height);
    for (const p of flakes) drawFlake(p, p.x, p.y);
  }

  function loop(time) {
    const dt = lastTime ? Math.min(34, time - lastTime) : 16.667;
    lastTime = time;
    drawFrame(dt);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (!enabled || raf) return;
    lastTime = 0;
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = null;
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createFlakes();
    if (enabled) {
      start();
    } else {
      drawStatic();
    }
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      pointer.tx = event.clientX;
      pointer.ty = event.clientY;
    },
    { passive: true }
  );

  window.addEventListener("resize", resize, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  resize();

  return {
    setEnabled(on) {
      enabled = on;
      if (on) start();
      else {
        stop();
        drawStatic();
      }
    },
  };
}

/* ---------------- cursor glow ---------------- */

function setupCursorGlow() {
  const glow = $("#cursor-glow");
  const bg = $(".bg-glow");
  if (!glow || !bg) return null;
  if (!window.matchMedia("(pointer: fine)").matches) return null;

  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let shiftX = 0;
  let shiftY = 0;
  let placed = false;
  let raf = null;
  let enabled = !root.classList.contains("fx-off");

  const render = () => {
    x += (targetX - x) * 0.16;
    y += (targetY - y) * 0.16;

    const wantX = (targetX / window.innerWidth - 0.5) * -26;
    const wantY = (targetY / window.innerHeight - 0.5) * -20;
    shiftX += (wantX - shiftX) * 0.07;
    shiftY += (wantY - shiftY) * 0.07;

    glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    bg.style.transform = `translate3d(${shiftX}px, ${shiftY}px, 0) scale(1.06)`;

    const moving =
      Math.abs(targetX - x) > 0.2 ||
      Math.abs(targetY - y) > 0.2 ||
      Math.abs(wantX - shiftX) > 0.05 ||
      Math.abs(wantY - shiftY) > 0.05;

    raf = moving ? requestAnimationFrame(render) : null;
  };

  const start = () => {
    if (!raf) raf = requestAnimationFrame(render);
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!placed) {
        x = targetX;
        y = targetY;
        placed = true;
      }
      if (!enabled) return;
      document.body.classList.add("has-pointer");
      start();
    },
    { passive: true }
  );

  const hide = () => document.body.classList.remove("has-pointer");
  document.documentElement.addEventListener("mouseleave", hide);
  window.addEventListener("blur", hide);

  return {
    setEnabled(on) {
      enabled = on;
      if (!on) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = null;
        }
        hide();
      } else if (placed) {
        document.body.classList.add("has-pointer");
        start();
      }
    },
  };
}

/* ---------------- emblem tilt ---------------- */

function setupEmblemTilt() {
  const emblem = $(".emblem");
  if (!emblem) return null;
  if (!window.matchMedia("(pointer: fine)").matches) return null;

  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let raf = null;
  let enabled = !root.classList.contains("fx-off");

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const render = () => {
    x += (targetX - x) * 0.08;
    y += (targetY - y) * 0.08;

    const rotX = (-y * 12).toFixed(2);
    const rotY = (x * 14).toFixed(2);
    const shiftX = (x * 8).toFixed(2);
    const shiftY = (y * 8).toFixed(2);

    emblem.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translate3d(${shiftX}px, ${shiftY}px, 0)`;

    const settled = Math.abs(targetX - x) < 0.001 && Math.abs(targetY - y) < 0.001;
    raf = settled ? null : requestAnimationFrame(render);
  };

  const start = () => {
    if (!raf) raf = requestAnimationFrame(render);
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || !enabled) return;
      const rect = emblem.getBoundingClientRect();
      const halfW = rect.width / 2 || 1;
      const halfH = rect.height / 2 || 1;
      targetX = clamp((event.clientX - (rect.left + halfW)) / halfW, -1, 1);
      targetY = clamp((event.clientY - (rect.top + halfH)) / halfH, -1, 1);
      start();
    },
    { passive: true }
  );

  const reset = () => {
    targetX = 0;
    targetY = 0;
    start();
  };

  document.documentElement.addEventListener("mouseleave", reset);
  window.addEventListener("blur", reset);

  return {
    setEnabled(on) {
      enabled = on;
      if (!on) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = null;
        }
        emblem.style.transform = "";
      } else {
        reset();
      }
    },
  };
}

/* ---------------- fx toggle ---------------- */

function setupFxToggle() {
  const toggle = $("#fx-toggle");
  if (!toggle) return;

  const label = $(".fx-toggle-text", toggle);
  let enabled = !root.classList.contains("fx-off");

  const apply = (on) => {
    enabled = on;
    root.classList.toggle("fx-off", !on);
    toggle.setAttribute("aria-checked", String(on));
    if (label) label.textContent = on ? "Снег вкл" : "Снег выкл";

    if (fx.snow) fx.snow.setEnabled(on);
    if (fx.cursor) fx.cursor.setEnabled(on);
    if (fx.emblem) fx.emblem.setEnabled(on);

    try {
      localStorage.setItem(STORAGE.fx, on ? "on" : "off");
    } catch {
      /* ignore */
    }
  };

  toggle.addEventListener("click", () => apply(!enabled));
  apply(enabled);
}

/* ---------------- reveal / nav ---------------- */

function setupReveal() {
  const items = $$(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  items.forEach((el) => observer.observe(el));
}

function setupHeader() {
  const header = $(".site-header");
  const burger = $("#burger");
  if (!header || !burger) return;

  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const closeNav = () => {
    header.classList.remove("nav-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Открыть меню");
  };

  burger.addEventListener("click", () => {
    const open = header.classList.toggle("nav-open");
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  });

  $$(".site-nav a").forEach((link) => link.addEventListener("click", closeNav));
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1040) closeNav();
  });
}

/* ---------------- boot ---------------- */

document.addEventListener("DOMContentLoaded", () => {
  renderTiers();
  renderExtras();
  renderOrders();
  updateOrdersBadge();

  setupDuration();
  setupCheckout();
  setupOrders();
  setupHeader();
  setupReveal();

  fx.snow = setupSnow();
  fx.cursor = setupCursorGlow();
  fx.emblem = setupEmblemTilt();
  setupFxToggle();

  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
});
