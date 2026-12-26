
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const DELAY = 5000; 




function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


function render(fileName, data) {
  const html = fs.readFileSync(path.join(__dirname, fileName), 'utf8');
  return html.replace(/{{(\w+)}}/g, (match, key) => data[key] ?? '');
}

function sendHtml(res, html, status = 200) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}


async function readForm(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}


const records = [
  { date: new Date(2026, 11, 1, 8, 10), message: 'Проснулся!' },
  { date: new Date(2026, 11, 1, 8, 30), message: 'Умылся.' },
  { date: new Date(2026, 11, 1, 8, 45), message: 'Варю кофе...' },
];

async function blogPage(req, res) {

  if (req.method === 'POST') {
    const form = await readForm(req);
    const delay = form.get('delay') === 'on';
    if (delay) await sleep(DELAY);

    const message = (form.get('message') || '').trim();
    if (message !== '') {
      records.push({ date: new Date(), message });
    }

    res.writeHead(303, { Location: delay ? '/blog?delay=on' : '/blog' });
    res.end();
    return;
  }


  const params = new URL(req.url, 'http://localhost').searchParams;
  const list = records
    .map((r, i) => `<p class="record ${i % 2 === 0 ? 'dark' : 'light'}">
        <strong>${r.date.toLocaleString('ru-RU')}</strong><br>
        ${escapeHtml(r.message)}
      </p>`)
    .join('\n      ');

  sendHtml(res, render('blog.html', {
    records: list,
    count: records.length,
    checked: params.get('delay') === 'on' ? 'checked' : '',
  }));
}



const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (url.pathname === '/') {
      res.writeHead(302, { Location: '/blog' });
      res.end();
    } else if (url.pathname === '/blog') {
      await blogPage(req, res);
    } else if (url.pathname === '/style.css') {
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
      res.end(fs.readFileSync(path.join(__dirname, 'style.css')));
    } else {
      sendHtml(res, '<h1>404: страница не найдена</h1>', 404);
    }
  } catch (err) {
    console.error(err);
    if (!res.headersSent) sendHtml(res, '<h1>500: ошибка сервера</h1>', 500);
  }
});

server.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});
