const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3002;

const names = ['ivan', 'petr', 'admin', 'anna'];

const files = {
  '/': ['login.html', 'text/html'],
  '/login.js': ['login.js', 'text/javascript'],
  '/jquery.min.js': ['jquery.min.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/check') {
    const name = (url.searchParams.get('name') || '').trim().toLowerCase();
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(names.includes(name) ? 'no' : 'yes');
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
});

server.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});