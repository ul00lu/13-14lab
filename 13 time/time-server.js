
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DELAY = 5000;



function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function render(fileName, data) {
  const html = fs.readFileSync(path.join(__dirname, fileName), 'utf8');
  return html.replace(/{{(\w+)}}/g, (match, key) => data[key] ?? '');
}

function sendHtml(res, html, status = 200) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}



const serverZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const timeZones = [
  ...new Set([...Intl.supportedValuesOf('timeZone'), 'UTC', serverZone]),
].sort();

async function timePage(res, params) {
  const delay = params.get('delay') === 'on';
  if (delay) await sleep(DELAY);

  // Предварительные расчёты
  let tz = params.get('timezone');
  if (!timeZones.includes(tz)) tz = serverZone;

  const now = new Date();
  const time = now.toLocaleTimeString('ru-RU', { timeZone: tz });
  const date = now.toLocaleDateString('ru-RU', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });


  const options = timeZones
    .map((x) => `<option value="${x}"${x === tz ? ' selected' : ''}>${x}</option>`)
    .join('\n          ');

  sendHtml(res, render('time.html', {
    time,
    date,
    timezone: tz,
    options,
    checked: delay ? 'checked' : '',
  }));
}



const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (url.pathname === '/') {
      res.writeHead(302, { Location: '/time' });
      res.end();
    } else if (url.pathname === '/time') {
      await timePage(res, url.searchParams);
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
