const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3003;

const addresses = new Map([
  ['8-111-456-78-90', 'Каменская, 56'],
  ['8-222-456-78-90', 'Красный проспект, 10'],
  ['8-333-456-78-90', 'Гоголя, 3'],
]);

const phoneFormat = /^8-\d{3}-\d{3}-\d{2}-\d{2}$/;
const orderFormat = /^\S.*\s[-–—]\s*[1-9]\d*$/;

const files = {
  '/': ['pizza.html', 'text/html'],
  '/pizza.js': ['pizza.js', 'text/javascript'],
  '/jquery.min.js': ['jquery.min.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
};

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function readForm(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

function sendAddress(res, phone) {
  const found = addresses.has(phone);
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ found, address: found ? addresses.get(phone) : '' }));
}

function sendConfirmation(res, form) {
  const phone = (form.get('phone') || '').trim();
  const address = (form.get('address') || '').trim();
  const lines = (form.get('order') || '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');

  const valid =
    phoneFormat.test(phone) &&
    address !== '' &&
    lines.length > 0 &&
    lines.every((line) => orderFormat.test(line));

  let data;
  if (valid) {
    addresses.set(phone, address);
    data = {
      title: 'Заказ подтверждён',
      content: `<dl>
      <dt>Телефон</dt><dd>${escapeHtml(phone)}</dd>
      <dt>Адрес доставки</dt><dd>${escapeHtml(address)}</dd>
      <dt>Заказ</dt><dd>${lines.map(escapeHtml).join('<br>')}</dd>
    </dl>`,
    };
  } else {
    data = {
      title: 'Заказ не принят',
      content: '<p>Проверьте телефон, заказ и адрес.</p>',
    };
  }

  const html = fs
    .readFileSync(path.join(__dirname, 'confirm.html'), 'utf8')
    .replace(/{{(\w+)}}/g, (match, key) => data[key] ?? '');

  res.writeHead(valid ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'POST' && url.pathname === '/address') {
      const form = await readForm(req);
      sendAddress(res, (form.get('phone') || '').trim());
      return;
    }
    if (req.method === 'POST' && url.pathname === '/order') {
      sendConfirmation(res, await readForm(req));
      return;
    }

    const file = files[url.pathname];
    if (file) {
      res.writeHead(200, { 'Content-Type': file[1] + '; charset=utf-8' });
      res.end(fs.readFileSync(path.join(__dirname, file[0])));
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404: страница не найдена');
    }
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
});

server.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});