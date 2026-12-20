// Minimal loopback-only server. Never expose Git metadata or unrelated files.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const base = path.resolve(__dirname, '..');
const mime = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  svg: 'image/svg+xml',
  png: 'image/png',
};
const server = http.createServer((req, res) => {
  const route = req.url.split('?')[0];
  const file = route === '/' ? 'index.html' : route.slice(1);
  if (
    !['GET', 'HEAD'].includes(req.method) ||
    !/^(?:index\.html|style\.css|(?:app|core|errors)\.js|assets\/[a-z0-9-]+\.svg)$/.test(file)
  ) {
    res.writeHead(404).end();
    return;
  }
  fs.readFile(path.join(base, file), (err, data) => {
    if (err) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': mime[file.split('.').pop()] + '; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});
server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
  console.log('AI Toolbox  http://127.0.0.1:' + server.address().port + '/');
});
