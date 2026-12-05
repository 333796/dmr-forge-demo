'use strict';

const menu = [
  { id: 'croissant', category: 'pastry', name: 'Круассан классический', detail: 'Сливочное масло, тонкие хрустящие слои', portion: '80 г', price: 190, image: 'ref-card-croissant', feature: 'ref-croissant', badge: 'Хит' },
  { id: 'chocolate', category: 'pastry', name: 'Пан о шоколя', detail: 'Две палочки бельгийского шоколада', portion: '90 г', price: 230, image: 'ref-card-chocolate', feature: 'ref-chocolate' },
  { id: 'almond', category: 'pastry', name: 'Круассан миндальный', detail: 'Миндальный крем и лепестки миндаля', portion: '110 г', price: 260, image: 'ref-almond' },
  { id: 'cinnamon', category: 'pastry', name: 'Синнабон', detail: 'Корица и сливочная глазурь', portion: '120 г', price: 260, image: 'ref-cinnamon', feature: 'ref-cinnamon', badge: 'Любимчик' },
  { id: 'mini-croissants', category: 'pastry', name: 'Мини-круассаны, 3 шт.', detail: 'Три маленьких круассана к кофе', portion: '120 г', price: 320, image: 'ref-minis' },
  { id: 'cookie', category: 'dessert', name: 'Шоколадное печенье', detail: 'Тёмный шоколад и мягкая середина', portion: '90 г', price: 240, image: 'ref-cookie' },
  { id: 'espresso', category: 'coffee', name: 'Эспрессо', detail: 'Насыщенный вкус и плотная текстура', portion: '35 мл', price: 160, image: 'espresso' },
  { id: 'cappuccino', category: 'coffee', name: 'Капучино', detail: 'Эспрессо и молочная пена', portion: '200 мл', price: 250, image: 'ref-cappuccino', badge: 'Хит' },
  { id: 'flat-white', category: 'coffee', name: 'Флэт уайт', detail: 'Двойной эспрессо и молоко', portion: '200 мл', price: 270, image: 'ref-flat-white' },
  { id: 'latte', category: 'coffee', name: 'Латте', detail: 'Много молока и мягкий эспрессо', portion: '300 мл', price: 280, image: 'ref-latte' },
  { id: 'raf', category: 'coffee', name: 'Ванильный раф', detail: 'Эспрессо со сливками и ванилью', portion: '300 мл', price: 320, image: 'ref-raf', badge: 'Фирменный' },
  { id: 'iced-latte', category: 'cold', name: 'Айс-латте', detail: 'Эспрессо, молоко и лёд', portion: '350 мл', price: 280, image: 'iced-latte' },
  { id: 'cold-brew', category: 'cold', name: 'Колд брю', detail: 'Кофе холодного заваривания', portion: '300 мл', price: 270, image: 'ref-cold-brew' },
  { id: 'iced-raf', category: 'cold', name: 'Айс-раф карамель', detail: 'Холодный кофе со сливками', portion: '350 мл', price: 320, image: 'iced-latte' },
  { id: 'matcha', category: 'other', name: 'Айс-матча', detail: 'Зелёный чай, молоко и лёд', portion: '350 мл', price: 320, image: 'ref-matcha', badge: 'Сезонное' },
  { id: 'lemonade', category: 'other', name: 'Лимонад лимон-мята', detail: 'Лимон, мята и газированная вода', portion: '400 мл', price: 260, image: 'ref-lemonade' },
  { id: 'eclair', category: 'dessert', name: 'Эклер ваниль–ягоды', detail: 'Ванильный крем и свежие ягоды', portion: '95 г', price: 280, image: 'ref-eclair', feature: 'ref-eclair' },
  { id: 'cheesecake', category: 'dessert', name: 'Баскский чизкейк', detail: 'Сливочная начинка и карамельная корочка', portion: '125 г', price: 340, image: 'ref-cheesecake', feature: 'ref-cheesecake', badge: 'Хит' }
];

const productById = new Map(menu.map(product => [product.id, product]));
const storageKey = 'dmr-forge-demo-cart-v1';
const money = amount => `${amount.toLocaleString('ru-RU')}\u00a0₽`;
const productGrid = document.querySelector('#product-grid');
const filters = document.querySelector('#filters');
const basket = document.querySelector('#basket');
const basketButton = document.querySelector('#open-basket');
const basketCount = document.querySelector('#basket-count');
const basketItems = document.querySelector('#basket-items');
const basketEmpty = document.querySelector('#basket-empty');
const basketSummary = document.querySelector('#basket-summary');
const basketTotal = document.querySelector('#basket-total');
const orderItems = document.querySelector('#order-items');
const orderEmpty = document.querySelector('#order-empty');
const orderTotal = document.querySelector('#order-total');
const orderContinue = document.querySelector('#order-continue');
const orderSteps = document.querySelectorAll('#order-steps li');
const copyOrder = document.querySelector('#copy-order');
const orderText = document.querySelector('#order-text');
const orderStatus = document.querySelector('#order-status');
const notice = document.querySelector('#notice');
let noticeTimer;
let orderCopied = false;

function restoreCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return new Map(menu.flatMap(({ id }) => {
      const quantity = saved?.[id];
      return Number.isInteger(quantity) && quantity > 0 ? [[id, Math.min(quantity, 99)]] : [];
    }));
  } catch {
    return new Map();
  }
}

let cart = restoreCart();

function saveCart() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(cart)));
  } catch {
    // Storage may be disabled. The cart still works for the current page.
  }
}

function renderProducts() {
  productGrid.innerHTML = menu.map(product => `
    <li class="product" data-category="${product.category}">
      <figure class="product-image">
        ${product.badge ? `<span class="tag">${product.badge}</span>` : ''}
        <img src="assets/${product.image}.webp" alt="" width="500" height="500" loading="lazy">
      </figure>
      <div class="product-info"><h3>${product.name}</h3><p>${product.detail}</p><small>${product.portion}</small></div>
      <div class="product-bottom">
        <span class="product-price">${money(product.price)}</span>
        <button class="add-button" type="button" data-add="${product.id}" aria-label="В заказ — ${product.name}">+</button>
      </div>
    </li>`).join('');
}

function renderFeatures() {
  document.querySelector('#features').innerHTML = menu.filter(product => product.feature).map(product => `
    <article class="feature">
      <figure class="feature-photo">
        ${product.badge ? `<span class="tag">${product.badge}</span>` : ''}
        <img src="assets/${product.feature}.webp" alt="" width="500" height="500" loading="lazy">
      </figure>
      <div class="feature-copy">
        <h3>${product.name}</h3><p>${product.detail}</p>
        <div class="feature-meta"><span>${product.portion}</span><strong>${money(product.price)}</strong></div>
        <button class="small-link" type="button" data-add="${product.id}" aria-label="Добавить в заказ — ${product.name}">В заказ <span aria-hidden="true">↗</span></button>
      </div>
    </article>`).join('');
}

function renderCoffeeList() {
  const coffee = ['espresso', 'cappuccino', 'flat-white', 'latte', 'raf', 'cold-brew'];
  document.querySelector('#coffee-list').innerHTML = coffee.map(id => {
    const product = productById.get(id);
    return `<button class="coffee-row" type="button" data-add="${id}" aria-label="Добавить в заказ — ${product.name}, ${product.portion}, ${money(product.price)}">
      <span><strong>${product.name}</strong><small>${product.detail}</small></span>
      <span class="coffee-row-price"><small>${product.portion}</small> ${money(product.price)}</span>
      <img class="coffee-preview" src="assets/${product.image}.webp" alt="" width="500" height="500" loading="lazy">
    </button>`;
  }).join('');
}

function renderRibbon(id, rows) {
  document.querySelector(`#${id}`).innerHTML = rows.map(images => `
    <div class="ribbon-row">${[...images, ...images].map(image => `<img src="assets/${image}.webp" alt="" width="500" height="500" loading="lazy">`).join('')}</div>`).join('');
}

function setFilter(category) {
  for (const button of filters.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === category));
  }
  for (const product of productGrid.children) {
    product.hidden = category !== 'all' && product.dataset.category !== category;
  }
}

function setOrderStep(step) {
  for (const [index, level] of orderSteps.entries()) {
    if (index === step) level.setAttribute('aria-current', 'step');
    else level.removeAttribute('aria-current');
  }
}

function renderBasket() {
  const selections = menu.filter(product => cart.has(product.id)).map(product => ({ ...product, quantity: cart.get(product.id) }));
  const count = selections.reduce((sum, item) => sum + item.quantity, 0);
  const total = selections.reduce((sum, item) => sum + item.price * item.quantity, 0);
  basketCount.textContent = count;
  basketButton.setAttribute('aria-label', `Заказ, товаров: ${count}`);
  basketEmpty.hidden = count > 0;
  basketSummary.hidden = count === 0;
  orderEmpty.hidden = count > 0;
  orderContinue.disabled = count === 0;
  basketTotal.textContent = money(total);
  orderTotal.textContent = money(total);
  const items = selections.map(item => `
    <li class="basket-item">
      <div><h3>${item.name}</h3><p>${money(item.price * item.quantity)}</p></div>
      <div class="stepper">
        <button class="step-button" type="button" data-id="${item.id}" data-step="-1" aria-label="Убавить — ${item.name}">−</button>
        <output aria-label="Количество — ${item.name}">${item.quantity}</output>
        <button class="step-button" type="button" data-id="${item.id}" data-step="1" aria-label="Добавить — ${item.name}" ${item.quantity === 99 ? 'disabled' : ''}>+</button>
      </div>
    </li>`).join('');
  basketItems.innerHTML = items;
  orderItems.innerHTML = items;
  orderText.value = ['DMR.Forge — демонстрационный заказ', ...selections.map(item => `${item.name} × ${item.quantity} — ${money(item.price * item.quantity)}`), `Итого: ${money(total)}`].join('\n');
  orderText.hidden = true;
  orderStatus.textContent = '';
  setOrderStep(basket.open && count ? 1 : 0);
}

function changeQuantity(id, step) {
  const quantity = Math.min((cart.get(id) ?? 0) + step, 99);
  if (quantity > 0) cart.set(id, quantity);
  else cart.delete(id);
  orderCopied = false;
  saveCart();
  renderBasket();
}

function announce(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 2300);
}

function openOrder() {
  basket.showModal();
  if (cart.size) setOrderStep(orderCopied ? 2 : 1);
}

function updateScenes() {
  const scenes = [...document.querySelectorAll('[data-scene]')].reverse();
  const nav = [...document.querySelectorAll('.site-nav a')];
  const index = document.querySelector('#scene-number');
  const name = document.querySelector('#scene-name');
  const masthead = document.querySelector('.masthead');
  const names = ['Начало', 'О нас', 'Меню', 'Кофе', 'Пекарня', 'Заказ', 'Контакты'];
  const navSections = ['', '#about', '#menu', '#menu', '#menu', '#catalog', '#contacts'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ribbons = [...document.querySelectorAll('.ribbon')];
  let scheduled = false;

  function paint() {
    scheduled = false;
    const headerScene = scenes.find(scene => scene.getBoundingClientRect().top <= masthead.offsetHeight / 2) ?? scenes.at(-1);
    const visibleScene = scenes.find(scene => scene.getBoundingClientRect().top < innerHeight * .44) ?? scenes.at(-1);
    const sceneNumber = Number(visibleScene.dataset.scene);
    document.body.dataset.header = headerScene.dataset.surface;
    document.body.dataset.index = visibleScene.dataset.surface;
    index.textContent = `${String(sceneNumber).padStart(2, '0')} / 07`;
    name.textContent = names[sceneNumber - 1];
    for (const link of nav) {
      if (link.getAttribute('href') === navSections[sceneNumber - 1]) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }

    if (reduced.matches) return;
    for (const ribbon of ribbons) {
      const bounds = ribbon.getBoundingClientRect();
      if (bounds.bottom < 0 || bounds.top > innerHeight) continue;
      const travel = Math.max(0, (innerHeight - bounds.top) * .17);
      ribbon.children[0].style.transform = `translateX(${-travel}px)`;
      ribbon.children[1].style.transform = `translateX(${travel - 196}px)`;
    }
  }

  function schedule() {
    if (!scheduled) requestAnimationFrame(paint);
    scheduled = true;
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  paint();
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', event => {
    if (hero.dataset.cupModel || reduced.matches || event.pointerType !== 'mouse') return;
    hero.style.setProperty('--pan-x', `${(event.clientX / innerWidth - .5) * 18}px`);
    hero.style.setProperty('--pan-y', `${(event.clientY / innerHeight - .5) * 12}px`);
    hero.style.setProperty('--pan-angle', `${(event.clientX / innerWidth - .5) * 14}deg`);
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.removeProperty('--pan-x');
    hero.style.removeProperty('--pan-y');
    hero.style.removeProperty('--pan-angle');
  });
}

filters.addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (button) setFilter(button.dataset.filter);
});

document.querySelector('main').addEventListener('click', event => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  const product = productById.get(button.dataset.add);
  if (cart.get(product.id) === 99) {
    announce('В заказе уже 99 порций этой позиции.');
    return;
  }
  changeQuantity(product.id, 1);
  announce(`${product.name} · в заказе`);
});

basketButton.addEventListener('click', openOrder);
orderContinue.addEventListener('click', openOrder);
basket.addEventListener('click', event => {
  if (event.target === basket) basket.close();
});
basket.addEventListener('close', () => setOrderStep(orderCopied ? 2 : 0));

for (const list of [basketItems, orderItems]) {
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    const { id, step } = button.dataset;
    changeQuantity(id, Number(step));
    const sameButton = list.querySelector(`[data-id="${id}"][data-step="${step}"]:enabled`);
    const fallback = list === basketItems ? basket.querySelector('.close-button') : basketButton;
    (sameButton ?? list.querySelector('button') ?? fallback).focus();
  });
}

copyOrder.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(orderText.value);
    orderCopied = true;
    setOrderStep(2);
    orderStatus.textContent = 'Список заказа скопирован.';
  } catch {
    orderText.hidden = false;
    orderText.focus();
    orderText.select();
    orderStatus.textContent = 'Скопируйте выделенный список вручную.';
  }
});

window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    cart = restoreCart();
    orderCopied = false;
    renderBasket();
  }
});

renderProducts();
renderFeatures();
renderCoffeeList();
renderRibbon('ribbon-bakery', [
  ['gallery-bar', 'ref-cinnamon', 'bakery', 'ref-cappuccino', 'ref-raf', 'ref-card-croissant', 'gallery-counter', 'ref-chocolate'],
  ['ref-card-chocolate', 'ref-cookie', 'ref-minis', 'gallery-counter', 'ref-eclair', 'gallery-bar', 'ref-almond', 'ref-cookie']
]);
renderRibbon('ribbon-order', [
  ['ref-matcha', 'ref-cheesecake', 'iced-latte', 'ref-cheesecake', 'ref-flat-white', 'ref-eclair', 'ref-cappuccino', 'ref-lemonade'],
  ['ref-card-croissant', 'gallery-bar', 'ref-cold-brew', 'cappuccino', 'ref-about', 'ref-raf', 'gallery-counter', 'ref-flat-white']
]);
renderBasket();
updateScenes();
