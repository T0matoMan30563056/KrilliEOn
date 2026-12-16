import dotenv from 'dotenv';
import cors from 'cors';
import express from 'express';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { Server } from 'socket.io';
import { generateAnswerBankWithAI } from './aiService.js';
import {
  deleteQuiz,
  getEffectiveGeminiKey,
  getQuizById,
  listQuizzes,
  saveQuiz,
  saveSettings,
} from './quizStore.js';
import { RoomManager } from './roomManager.js';
import { getAppRootDir, isSingleExecutable } from './runtimePaths.js';
import { registerSocketHandlers } from './socketHandlers.js';

const APP_ROOT = getAppRootDir();
dotenv.config({ path: path.join(APP_ROOT, '.env') });

const CLIENT_DIST_DIR = path.join(APP_ROOT, 'client', 'dist');
const DEFAULT_PORT = Number(process.env.PORT) || 3000;

const VIRTUAL_IFACE_PATTERN =
  /vethernet|wsl|docker|vmware|virtualbox|hyper-v|vpn|wireguard|tailscale|zerotier|hamachi|radmin|nordlynx|proton|tap|tun|loopback/i;

function isPrivateLanIpv4(ip) {
  return (
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
  );
}

export function getLocalNetworkIps() {
  const interfaces = os.networkInterfaces();
  const candidates = [];
  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal && !addr.address.startsWith('169.254.')) {
        const lower = name.toLowerCase();
        const isVirtual = VIRTUAL_IFACE_PATTERN.test(lower);
        const isWifi = lower.includes('wi-fi') || lower.includes('wlan');
        const isEthernet = lower.includes('ethernet') || lower.includes('eth');
        const isPrivate = isPrivateLanIpv4(addr.address);
        candidates.push({
          ip: addr.address,
          name,
          isVirtual,
          isPrivate,
          isPreferredAdapter: isWifi || isEthernet,
        });
      }
    }
  }
  candidates.sort(
    (a, b) =>
      Number(a.isVirtual) - Number(b.isVirtual) ||
      Number(b.isPrivate) - Number(a.isPrivate) ||
      Number(b.isPreferredAdapter) - Number(a.isPreferredAdapter)
  );
  return candidates.map((c) => c.ip);
}

export function getLocalNetworkIp() {
  return getLocalNetworkIps()[0] || 'localhost';
}

export function createKrillieonServer(port = DEFAULT_PORT) {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  });
  const roomManager = new RoomManager(io);

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/network-info', (req, res) => {
    const ips = getLocalNetworkIps();
    const reqHost = req.hostname && req.hostname !== 'localhost' && req.hostname !== '127.0.0.1' ? req.hostname : '';
    const ip = ips[0] || reqHost || 'localhost';
    const activePort = server.address()?.port || port;
    res.json({ ip, ips, port: activePort, url: `http://${ip}:${activePort}` });
  });

  app.get('/api/settings', async (_req, res) => {
    const { source } = await getEffectiveGeminiKey();
    res.json({ hasGeminiKey: source !== 'none', keySource: source });
  });

  app.post('/api/settings', async (req, res) => {
    try {
      await saveSettings({ geminiApiKey: req.body?.geminiApiKey ?? '' });
      const { source } = await getEffectiveGeminiKey();
      res.json({ hasGeminiKey: source !== 'none', keySource: source });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/quizzes', async (_req, res) => {
    try {
      res.json({ quizzes: await listQuizzes() });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/quizzes/:id', async (req, res) => {
    try {
      res.json({ quiz: await getQuizById(req.params.id) });
    } catch {
      res.status(404).json({ error: 'Quiz not found' });
    }
  });

  app.post('/api/quizzes', async (req, res) => {
    try {
      res.json({ quiz: await saveQuiz(req.body) });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.delete('/api/quizzes/:id', async (req, res) => {
    try {
      res.json(await deleteQuiz(req.params.id));
    } catch (err) {
      res.status(404).json({ error: err.message });
    }
  });

  app.post('/api/ai/generate-answers', async (req, res) => {
    try {
      const prompt = String(req.body?.prompt || '').trim();
      const language = req.body?.language === 'en' ? 'en' : 'no';
      if (!prompt) return res.status(400).json({ error: 'Prompt is required' });
      const { key } = await getEffectiveGeminiKey();
      if (!key) return res.status(400).json({ error: 'missing_gemini_key' });
      res.json({ answers: await generateAnswerBankWithAI(prompt, language, key) });
    } catch (err) {
      res.status(500).json({ error: err.message || 'AI generation failed' });
    }
  });

  if (fs.existsSync(CLIENT_DIST_DIR)) {
    app.use(express.static(CLIENT_DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
      res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
    });
  }

  registerSocketHandlers(io, roomManager);
  return { app, server, io, roomManager };
}

const isMain =
  isSingleExecutable() ||
  (process.argv[1] &&
    typeof import.meta?.url === 'string' &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url));

if (isMain) {
  const { server } = createKrillieonServer(DEFAULT_PORT);
  server.on('error', (err) => {
    console.error(`\n[KrilliEOn] Kunne ikke starte server på port ${DEFAULT_PORT}: ${err.message}`);
    if (isSingleExecutable()) {
      console.log('Trykk Ctrl+C eller lukk vinduet.');
      process.stdin.resume();
    } else {
      process.exit(1);
    }
  });
  server.listen(DEFAULT_PORT, '0.0.0.0', async () => {
    const localUrl = `http://localhost:${DEFAULT_PORT}`;
    const lanIps = getLocalNetworkIps();
    const primaryIp = lanIps[0] || 'localhost';
    const lanUrl = `http://${primaryIp}:${DEFAULT_PORT}`;
    console.log('\n==================================================');
    console.log('  KrilliEOn LAN Server Running (0.0.0.0)!');
    console.log(`  Local Host : ${localUrl}`);
    console.log(`  LAN / Wifi : ${lanUrl}`);
    if (lanIps.length > 1) {
      console.log(`  Other IPs  : ${lanIps.slice(1).map((ip) => `http://${ip}:${DEFAULT_PORT}`).join(', ')}`);
    }
    console.log(`  Firewall   : Allow inbound TCP port ${DEFAULT_PORT} (Private & Public)`);
    console.log('==================================================\n');
    try {
      console.log(await QRCode.toString(lanUrl, { type: 'terminal', small: true }));
    } catch {
      // Non-fatal if terminal QR rendering fails
    }
    if (isSingleExecutable() && process.platform === 'win32') {
      execFile('cmd.exe', ['/c', 'start', '', localUrl], () => {});
    }
  });
}
