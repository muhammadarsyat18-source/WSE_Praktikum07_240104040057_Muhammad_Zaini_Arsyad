'use strict';

const fs = require('node:fs');
const base = 'https://localhost:' + (process.env.PORT || 3543);
const results = [];
const book = { judul: 'Praktik API Kampus', tersedia: true };
const list = 'query($q:String){buku(q:$q){id judul tersedia}}';
const add = 'mutation($input:BukuInput!){tambahBuku(input:$input){id judul tersedia}}';

async function send(method, path, token, input) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (input !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, {
    method, headers, signal: AbortSignal.timeout(6000),
    body: typeof input === 'string' ? input : JSON.stringify(input)
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  return { method, path, status: response.status, body, location: response.headers.get('location'), empty: !text };
}

function check(name, result, expected, condition, reason) {
  const code = result.body?.error?.code || result.body?.errors?.[0]?.extensions?.code;
  const actual = [result.status, code].filter(Boolean).join(' ');
  const pass = String(expected) === actual && Boolean(condition);
  const body = structuredClone(result.body);
  if (body?.data?.access_token) body.data.access_token = '[disamarkan]';
  results.push({
    name, route: result.method + ' ' + result.path, expected, actual, pass, reason,
    location: result.location, body
  });
  console.log([pass ? 'PASS' : 'FAIL', name, actual, 'target ' + expected].join(' | '));
  if (!pass) throw Error('Respons berbeda dari harapan pada ' + name);
}

function errorCase(name, result, expected, reason) {
  check(name, result, expected, true, reason);
}

function gql(token, query, variables) {
  return send('POST', '/graphql', token, { query, variables });
}

async function login(username, password, role) {
  const result = await send('POST', '/auth/login', null, { username, password });
  const session = result.body?.data;
  check('Login ' + username, result, 200,
    session?.role === role && session.token_type === 'Bearer' && session.expires_in === 900 && session.access_token,
    'Sesi ' + role + ' berlaku 900 detik.');
  return session.access_token;
}

async function main() {
  const health = await send('GET', '/health');
  check('Kesehatan server', health, 200, health.body.status === 'ok', 'Server mengirim status ok.');
  errorCase('REST tanpa token', await send('GET', '/api/buku'), '401 TOKEN_REQUIRED', 'GET membutuhkan token sesi.');
  errorCase('GraphQL tanpa token', await gql(null, list), '401 TOKEN_REQUIRED', 'Middleware menolak query tanpa sesi.');
  const reader = await login('pembaca', process.env.READER_PASSWORD, 'reader');
  const initial = await send('GET', '/api/buku', reader);
  const books = initial.body.data;
  check('Daftar REST', initial, 200, Array.isArray(books), 'Pembaca menerima daftar buku.');
  errorCase('Pembaca menulis REST', await send('POST', '/api/buku', reader, book),
    '403 FORBIDDEN', 'Operasi tambah khusus admin.');
  const view = await gql(reader, list);
  const normalized = books.map(item => ({ ...item, id: String(item.id) }));
  check('Daftar GraphQL', view, 200, JSON.stringify(view.body.data.buku) === JSON.stringify(normalized),
    'Judul dan ketersediaan cocok setelah ID disamakan.');
  const denied = await gql(reader, add, { input: book });
  check('Mutation pembaca', denied, '200 FORBIDDEN', denied.body.data === null,
    'Resolver menolak penulisan dan data bernilai null.');
  const again = await send('GET', '/api/buku', reader);
  check('Sesudah penolakan', again, 200, JSON.stringify(again.body.data) === JSON.stringify(books),
    'Isi katalog sama dengan sebelum kedua percobaan tulis.');
  const admin = await login('admin', process.env.ADMIN_PASSWORD, 'admin');
  const made = await gql(admin, add, { input: book });
  const id = made.body.data.tambahBuku.id;
  check('Tambah GraphQL', made, 200, id && made.body.data.tambahBuku.judul === book.judul,
    'Server memberikan ID untuk buku baru.');
  const path = '/api/buku/' + id;
  const detail = await send('GET', path, reader);
  check('Detail REST', detail, 200, detail.body.data.judul === book.judul && detail.body.data.tersedia,
    'REST menemukan judul yang ditulis lewat mutation.');
  const removed = await send('DELETE', path, admin);
  check('Hapus REST', removed, 204, removed.empty, 'Penghapusan berhasil dengan body kosong.');
  const missing = await gql(reader, 'query($id:ID!){detailBuku(id:$id){id}}', { id });
  check('Detail GraphQL', missing, 200, missing.body.data.detailBuku === null,
    'Buku yang sudah dihapus menghasilkan null.');
  const created = await send('POST', '/api/buku', admin, book);
  const key = created.body.data.id;
  const target = '/api/buku/' + key;
  check('Tambah REST', created, 201, key && created.location === target, 'Location menunjuk buku baru.');
  const updated = await send('PUT', target, admin, { ...book, tersedia: false });
  check('Ubah REST', updated, 200, updated.body.data.tersedia === false, 'Status berubah menjadi tidak tersedia.');
  const search = await gql(reader, list, { q: 'api kampus' });
  check('Pencarian GraphQL', search, 200,
    search.body.data.buku.some(item => item.id === String(key) && !item.tersedia),
    'Pencarian menemukan perubahan dari PUT.');
  const edited = await gql(admin, 'mutation($key:ID!,$input:BukuInput!){ubahBuku(id:$key,input:$input){tersedia}}',
    { key, input: book });
  check('Ubah GraphQL', edited, 200, edited.body.data.ubahBuku.tersedia, 'Buku kembali tersedia.');
  const deleted = await gql(admin, 'mutation($key:ID!){hapusBuku(id:$key)}', { key });
  check('Hapus GraphQL', deleted, 200, deleted.body.data.hapusBuku, 'Mutation mengembalikan true.');
  errorCase('Detail setelah hapus', await send('GET', target, reader), '404 BOOK_NOT_FOUND',
    'REST tidak menemukan buku yang dihapus via GraphQL.');
  errorCase('Variabel keliru', await gql(reader, list, { q: 10 }), '400 GRAPHQL_ERROR', 'Angka 10 ditolak oleh tipe String.');
  errorCase('Query terlalu panjang', await gql(reader, 'q'.repeat(2001)), '400 INVALID_GRAPHQL_REQUEST',
    'Dokumen melampaui 2.000 karakter.');
  errorCase('Terlalu banyak field', await gql(reader, '{buku{' + 'id '.repeat(25) + '}}'),
    '400 QUERY_TOO_COMPLEX', 'Jumlah field melebihi batas 25.');
  for (const [name, data, reason] of [
    ['Judul spasi', { judul: ' ' }, 'Judul kosong setelah pemangkasan.'],
    ['Tipe ketersediaan', { tersedia: 'true' }, 'String ditolak untuk kolom boolean.'],
    ['ID tambahan', { id: 90 }, 'ID ditentukan oleh server.']
  ]) {
    errorCase(name, await send('POST', '/api/buku', admin, { ...book, ...data }), '400 INVALID_BOOK', reason);
  }
  errorCase('JSON rusak', await send('POST', '/api/buku', admin, '{'), '400 INVALID_JSON', 'Objek JSON tidak lengkap.');
  errorCase('Batas ukuran', await send('POST', '/api/buku', admin, { judul: 'a'.repeat(11000) }),
    '413 PAYLOAD_TOO_LARGE', 'Body melampaui 10 KB.');
  errorCase('ID nol', await send('GET', '/api/buku/0', admin), '400 INVALID_ID', 'ID harus bilangan positif.');
  const final = await send('GET', '/api/buku', reader);
  check('Daftar akhir', final, 200, JSON.stringify(final.body.data) === JSON.stringify(books),
    'Semua data uji telah dihapus dari katalog.');
  for (const [name, token] of [['pembaca', reader], ['admin', admin]]) {
    const out = await send('POST', '/auth/logout', token);
    check('Logout ' + name, out, 204, out.empty, 'Server mengakhiri sesi.');
    errorCase('Token lama ' + name, await send('GET', '/api/buku', token),
      '401 INVALID_TOKEN', 'Sesi yang dicabut tidak dapat dipakai lagi.');
  }
  console.log('HASIL: ' + results.length + '/' + results.length + ' PASS');
  if (process.argv.includes('--simpan')) {
    fs.writeFileSync('docs/respons.json', JSON.stringify(results, null, 2) + '\n');
  }
}

main().catch(error => {
  console.error('Pengujian berhenti:', error.cause?.code || error.message);
  process.exitCode = 1;
});
