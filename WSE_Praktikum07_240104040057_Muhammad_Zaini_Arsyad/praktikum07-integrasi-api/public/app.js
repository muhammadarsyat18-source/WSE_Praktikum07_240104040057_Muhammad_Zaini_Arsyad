'use strict';

const element = id => document.getElementById(id);
let token;

function clearSession(message) {
  token = undefined;
  element('catalog').hidden = true;
  element('session').hidden = true;
  element('adminPanel').hidden = true;
  element('adminPanel').reset();
  element('mode').value = 'rest';
  element('filter').reset();
  element('books').replaceChildren();
  element('access').hidden = false;
  element('notice').textContent = message;
}

async function request(path, method = 'GET', body) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, {
    method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(8000)
  });
  if (response.status === 204) return;
  const payload = await response.json();
  if (response.status === 401 && token) clearSession('Silakan masuk kembali.');
  if (payload.errors?.length) throw Error(payload.errors[0].message);
  if (!response.ok) throw Error(payload.error?.message || 'HTTP ' + response.status);
  return payload.data;
}

async function graphql(query, variables) {
  return request('/graphql', 'POST', { query, variables });
}

function bookRow(book) {
  const row = document.createElement('li');
  const number = document.createElement('b');
  const title = document.createElement('span');
  const status = document.createElement('em');
  number.textContent = String(book.id).padStart(2, '0');
  title.textContent = book.judul;
  status.textContent = book.tersedia ? 'Tersedia' : 'Tidak tersedia';
  status.classList.toggle('out', !book.tersedia);
  row.append(number, title, status);
  return row;
}

async function loadBooks() {
  const q = element('search').value.trim();
  const mode = element('mode').selectedOptions[0].textContent;
  const status = element('status');
  status.textContent = 'Memuat katalog…';
  element('books').replaceChildren();
  let books;
  if (element('mode').value === 'rest') {
    books = await request('/api/buku?q=' + encodeURIComponent(q));
  } else {
    const result = await graphql('query($q:String){buku(q:$q){id judul tersedia}}', { q });
    books = result.buku;
  }
  element('books').replaceChildren(...books.map(bookRow));
  status.textContent = books.length ? books.length + ' buku ditemukan melalui ' + mode : 'Tidak ada buku yang cocok.';
}

async function login() {
  const username = element('username').value;
  const password = element('password').value;
  element('password').value = '';
  element('notice').textContent = 'Memeriksa akun…';
  const session = await request('/auth/login', 'POST', { username, password });
  token = session.access_token;
  element('account').textContent = session.role === 'admin' ? 'Admin' : 'Pembaca';
  element('access').hidden = true;
  element('session').hidden = false;
  element('catalog').hidden = false;
  element('adminPanel').hidden = session.role !== 'admin';
  await loadBooks();
}

async function add() {
  const input = { judul: element('judul').value.trim(), tersedia: element('tersedia').checked };
  if (!input.judul) throw Error('Masukkan judul buku.');
  if (element('mode').value === 'rest') {
    await request('/api/buku', 'POST', input);
  } else {
    await graphql('mutation($input:BukuInput!){tambahBuku(input:$input){id}}', { input });
  }
  element('adminPanel').reset();
  element('filter').reset();
  await loadBooks();
}

async function logout() {
  try {
    await request('/auth/logout', 'POST');
    clearSession('Anda sudah keluar.');
  } catch {
    clearSession('Sesi lokal selesai. Pencabutan di server belum terkonfirmasi.');
  }
}

function listen(id, eventType, action) {
  element(id).addEventListener(eventType, async event => {
    event.preventDefault();
    const controls = document.querySelectorAll('input, select, button');
    controls.forEach(control => { control.disabled = true; });
    element('status').classList.remove('error');
    try {
      await action();
    } catch (error) {
      const message = element(token ? 'status' : 'notice');
      message.textContent = error.message;
      message.classList.add('error');
    } finally {
      controls.forEach(control => { control.disabled = false; });
      element('load').disabled = !token;
    }
  });
}

listen('access', 'submit', login);
listen('filter', 'submit', loadBooks);
listen('mode', 'change', loadBooks);
listen('adminPanel', 'submit', add);
listen('logout', 'click', logout);
