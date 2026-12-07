import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {networkInterfaces} from 'node:os';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const relative = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = path.resolve(root, '.' + relative);
    if (!file.startsWith(root) || relative.includes('..')) { res.writeHead(403).end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  } catch { res.writeHead(404).end('Not found'); }
});
const lan=process.argv.includes('--lan');
server.listen(Number(process.env.PORT) || (lan?4176:4173), lan?'0.0.0.0':'127.0.0.1', () => {
  const port=server.address().port;
  console.log('ORBIT · http://localhost:' + port);
  if(lan){
    console.log('Connect your phone to the same Wi-Fi and open one of these local addresses:');
    for(const entries of Object.values(networkInterfaces()))for(const address of entries||[]){
      if(address.family==='IPv4'&&!address.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address.address))console.log('  http://'+address.address+':'+port);
    }
    console.log('This preview is available on your local network until you stop this terminal (Ctrl+C).');
  }
});
export default server;
