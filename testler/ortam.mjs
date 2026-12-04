// Test ortamı: statik dosya sunucusu + yerel MQTT aracısı (WebSocket).
// Site derlemesizdir; bu dosyalar yalnız testler içindir (npm install ile aedes, ws).

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const TURLER = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.yaml': 'text/yaml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json',
};

/** Depo kökünü sunan küçük statik sunucu. */
export function statikSunucu(kok) {
  return new Promise((coz) => {
    const sunucu = createServer(async (istek, yanit) => {
      const yol = normalize(decodeURIComponent(new URL(istek.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
      const dosya = join(kok, yol || 'index.html');
      if (!dosya.startsWith(kok)) { yanit.writeHead(403).end(); return; }
      try {
        const bilgi = await stat(dosya);
        const gercek = bilgi.isDirectory() ? join(dosya, 'index.html') : dosya;
        const icerik = await readFile(gercek);
        yanit.writeHead(200, { 'Content-Type': TURLER[extname(gercek)] || 'application/octet-stream' }).end(icerik);
      } catch {
        yanit.writeHead(404).end('yok');
      }
    });
    sunucu.listen(0, '127.0.0.1', () => coz({ adres: `http://localhost:${sunucu.address().port}/`, kapat: () => sunucu.close() }));
  });
}

/** Yerel MQTT aracısı: gerçek cihazlar arası yolun (MqttTasiyici) testi için. */
export function yerelAraci() {
  const aedes = require('aedes')();
  const { WebSocketServer, createWebSocketStream } = require('ws');
  return new Promise((coz) => {
    const wss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
    let mesajSayisi = 0;
    aedes.on('publish', (paket, istemci) => { if (istemci) mesajSayisi++; });
    wss.on('connection', (ws) => aedes.handle(createWebSocketStream(ws)));
    wss.on('listening', () => coz({
      adres: `ws://localhost:${wss.address().port}/mqtt`,
      mesajSayisi: () => mesajSayisi,
      kapat: () => { wss.close(); aedes.close(); },
    }));
  });
}

export function playwrightYukle() {
  return require('playwright');
}
