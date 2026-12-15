function escapeText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const API = location.protocol === 'file:' ? 'http://localhost:3000/api' : '/api';
const preview = location.hostname.endsWith('.github.io');
const previewItems = preview ? fetch('./preview.json').then(response => response.json()) : null;
let products = [];
const cart = [];
let page = 1;
let pages = 1;

const catalog = document.getElementById('catalog');
const cartCount = document.getElementById('cart-count');
const cartSum = document.getElementById('cart-sum');
const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category');
const sortSelect = document.getElementById('sort');

function renderProducts() {
  catalog.innerHTML = products.map(p => `
    <div class="card">
      <div class="category">${escapeText(p.category)}</div>
      <h3>${escapeText(p.title)}</h3>
      <div class="price">${Number(p.price).toLocaleString('ru-RU')} ₽</div>
      <div class="stock">В наличии: ${p.stock} шт.</div>
      <button data-id="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>В корзину</button>
    </div>
  `).join('');
}

function renderCart() {
  cartCount.textContent = cart.length;
  cartSum.textContent = cart
    .reduce((sum, p) => sum + Number(p.price), 0)
    .toLocaleString('ru-RU');
}

function groupCart() {
  const counts = {};
  cart.forEach(p => { counts[p.id] = (counts[p.id] || 0) + 1; });
  return Object.entries(counts).map(([id, quantity]) => ({ id: Number(id), quantity }));
}

catalog.addEventListener('click', e => {
  if (e.target.tagName !== 'BUTTON') return;
  const product = products.find(p => p.id === Number(e.target.dataset.id));
  const inCart = cart.filter(p => p.id === product.id).length;
  if (inCart >= product.stock) {
    alert('Больше нет в наличии');
    return;
  }
  console.log(product.title);
  cart.push(product);
  renderCart();
});

// ---------- Каталог с фильтрами и страницами ----------
let requestNumber = 0;
async function loadCatalog() {
  const current = ++requestNumber;
  const params = new URLSearchParams({ page, limit: 8 });
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
  if (categorySelect.value) params.set('category', categorySelect.value);
  if (sortSelect.value) params.set('sort', sortSelect.value);
  try {
    const data = preview ? previewCatalog(await previewItems, params) : await requestCatalog(params);
    if (current !== requestNumber) return;
    products = data.items;
    pages = data.pages;
    renderProducts();
    if (products.length === 0) catalog.innerHTML = '<p>Ничего не найдено</p>';
    document.getElementById('page-info').textContent = 'Страница ' + page + ' из ' + pages;
    document.getElementById('prev').disabled = page <= 1;
    document.getElementById('next').disabled = page >= pages;
  } catch (err) {
    if (current !== requestNumber) return;
    catalog.innerHTML = '<p>Не удалось загрузить товары. Запущен ли сервер?</p>';
    console.error(err);
  }
}

async function loadCategories() {
  const list = preview
    ? Array.from(new Map((await previewItems).map(p => [p.category_id, {id: p.category_id, name: p.category}])).values())
    : await fetch(API + '/categories').then(response => response.json());
  categorySelect.innerHTML = '<option value="">Все категории</option>' +
    list.map(c => `<option value="${c.id}">${escapeText(c.name)}</option>`).join('');
}

function resetAndLoad() {
  page = 1;
  loadCatalog();
}

let timer;
searchInput.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(resetAndLoad, 300);
});
categorySelect.addEventListener('change', resetAndLoad);
sortSelect.addEventListener('change', resetAndLoad);
document.getElementById('prev').addEventListener('click', () => { page--; loadCatalog(); });
document.getElementById('next').addEventListener('click', () => { page++; loadCatalog(); });

async function checkout() {
  const token = localStorage.getItem('token');
  if (!token) return alert('Сначала войдите или зарегистрируйтесь');
  if (cart.length === 0) return alert('Корзина пуста');
  try {
    const response = await fetch(API + '/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ items: groupCart() })
    });
    const data = await response.json();
    if (response.status === 401) {
      logout();
      throw new Error('Сессия истекла, войдите снова');
    }
    if (!response.ok) throw new Error(data.error || 'Ошибка оформления заказа');
    alert('Заказ №' + data.orderId + ' оформлен. Сумма: ' + Number(data.total).toLocaleString('ru-RU') + ' ₽');
    cart.length = 0;
    renderCart();
    await loadCatalog();
  } catch (err) {
    alert(err.message);
  }
}

// ---------- Вход и регистрация ----------
function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  updateAuthUI();
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  updateAuthUI();
}

function updateAuthUI() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  document.getElementById('auth-guest').hidden = !!user;
  document.getElementById('auth-user').hidden = !user;
  document.getElementById('admin-link').hidden = user?.role !== 'admin';
  if (user) document.getElementById('user-email').textContent = user.email;
}

async function sendAuth(path) {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const response = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Ошибка');
  return data;
}

async function login() {
  try {
    const data = await sendAuth('/login');
    saveAuth(data.token, data.user);
  } catch (err) {
    alert(err.message);
  }
}

async function register() {
  try {
    await sendAuth('/register');
    await login();
  } catch (err) {
    alert(err.message);
  }
}

document.getElementById('checkout').addEventListener('click', checkout);
document.getElementById('login-btn').addEventListener('click', login);
document.getElementById('register-btn').addEventListener('click', register);
document.getElementById('logout-btn').addEventListener('click', logout);

updateAuthUI();
if (preview) {
  document.getElementById('preview-note').hidden = false;
  document.getElementById('auth-user').hidden = true;
  document.getElementById('auth-guest').hidden = true;
  document.getElementById('checkout').hidden = true;
}
loadCategories().catch(console.error);
loadCatalog();

document.getElementById('clear-cart').addEventListener('click', () => {
  cart.length = 0;
  renderCart();
});

async function requestCatalog(params) {
  const response = await fetch(API + '/catalog?' + params);
  if (!response.ok) throw new Error('Ошибка сервера: ' + response.status);
  return response.json();
}

function previewCatalog(items, params) {
  const search = (params.get('search') || '').toLocaleLowerCase('ru');
  const category = params.get('category');
  const filtered = items.filter(p => p.title.toLocaleLowerCase('ru').includes(search)
    && (!category || String(p.category_id) === category));
  const sort = params.get('sort');
  if (sort) filtered.sort((a, b) => sort === 'price_asc' ? a.price - b.price : b.price - a.price);
  const offset = (Number(params.get('page')) - 1) * 8;
  return { items: filtered.slice(offset, offset + 8), pages: Math.max(1, Math.ceil(filtered.length / 8)) };
}
