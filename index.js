'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { extractPrompt, ownerCommand, eligible, createLimiter } = require('./bot');
const { askGemini } = require('./gemini');
const { getConfig } = require('./config');
const config = getConfig(process.env, __dirname);

const apiKey = (process.env.GEMINI_API_KEY || '').trim();
const model = (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();
function positiveInt(value, fallback, minimum) {
  const n = Number(value);
  return Number.isInteger(n) && n >= minimum ? n : fallback;
}
const limiter = createLimiter({
  cooldownMs: positiveInt(process.env.COOLDOWN_SECONDS, 12, 5) * 1000,
  dailyLimit: positiveInt(process.env.DAILY_AI_LIMIT, 100, 1)
});
const dataDir = config.dataDir;
const groupsFile = path.join(dataDir, 'enabled-groups.json');
fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const qrFile = path.join(dataDir, 'login-qr.txt');
function clearQR() {
  try { fs.rmSync(qrFile, { force: true }); } catch {}
}
clearQR();
let groups = new Set();
if (fs.existsSync(groupsFile)) {
  try {
    const saved = JSON.parse(fs.readFileSync(groupsFile, 'utf8'));
    if (!Array.isArray(saved)) throw new Error('Invalid list');
    groups = new Set(saved.filter(id => typeof id === 'string' && id.endsWith('@g.us')));
  } catch {
    console.error('Group settings invalid. Fix or remove data/enabled-groups.json before restarting.');
    process.exit(1);
  }
}
function saveGroups(next) {
  const temp = groupsFile + '.tmp';
  fs.writeFileSync(temp, JSON.stringify([...next], null, 2), { mode: 0o600 });
  fs.renameSync(temp, groupsFile);
  groups = next;
}
const client = new Client({
  authStrategy: new LocalAuth({ clientId: 'chamod-ai', dataPath: path.join(dataDir, 'auth') }),
  webVersionCache: { type: 'local', path: path.join(dataDir, 'web-cache') },
  puppeteer: config.browser
});

client.on('qr', qr => {
  if (config.privateQR) {
    qrcode.generate(qr, { small: true }, code => {
      try {
        fs.writeFileSync(qrFile + '.tmp', code + '\n', { mode: 0o600 });
        fs.renameSync(qrFile + '.tmp', qrFile);
        console.log('QR ready. Use your private Railway SSH terminal to view login-qr.txt. Do not share it.');
      } catch { console.error('Could not save private login QR. Check persistent volume permissions.'); }
    });
  } else {
    console.log('Open WhatsApp > Linked devices > Link a device. Scan the QR yourself.');
    qrcode.generate(qr, { small: true });
  }
});
client.on('authenticated', clearQR);
client.on('ready', () => {
  clearQR();
  console.log('Chamod AI connected. Enabled groups:', groups.size);
  console.log(apiKey ? 'AI mode enabled.' : 'Local test mode (no Gemini key).');
});
client.on('auth_failure', () => { clearQR(); console.error('Authentication failed. Check linked devices on the dedicated phone.'); });
client.on('disconnected', () => {
  clearQR();
  console.warn('WhatsApp disconnected. Restarting may be required.');
  if (config.cloud) void shutdown(1);
});

// Owner commands must be sent manually FROM the dedicated bot number.
client.on('message_create', async msg => {
  if (!msg.fromMe || msg.type !== 'chat') return;
  const command = ownerCommand(msg.body);
  if (!command) return;
  const id = msg.to;
  if (typeof id !== 'string' || !id.endsWith('@g.us')) return;
  try {
    if (command === 'enable') {
      // Inform members before enabling. Only use after members agree.
      await client.sendMessage(id, '🤖 Chamod AI සක්‍රිය කරනවා. මෙය unofficial AI bot එකක්. "Chamod AI" කියා පටන් ගන්න messages පමණක් AI පිළිතුරු සඳහා Google Gemini වෙත යැවිය හැක. රහස් හෝ පෞද්ගලික දත්ත එවන්න එපා. මෙහි local chat history එකක් සුරකින්නේ නැහැ.');
      const next = new Set(groups);
      next.add(id);
      saveGroups(next);
    } else if (command === 'disable') {
      const next = new Set(groups);
      next.delete(id);
      saveGroups(next);
      await client.sendMessage(id, 'Chamod AI මේ group එකේ අක්‍රිය කළා.');
    } else {
      await client.sendMessage(id, groups.has(id) ? 'Chamod AI: ON' : 'Chamod AI: OFF');
    }
  } catch {
    console.error('Owner command failed. Check connection and local file permissions.');
  }
});

client.on('message', async msg => {
  if (!eligible(msg, groups)) return;
  const prompt = extractPrompt(msg.body);
  const usesAI = Boolean(prompt && apiKey);
  if (!limiter.acquire(msg.from, usesAI)) return;
  try {
    let answer;
    if (!prompt) answer = 'හායි buddy! 😊 මම Chamod AI. මගෙන් ප්‍රශ්නයක් අහන්න.';
    else if (!apiKey) answer = 'හායි buddy! 😊 Bot එක වැඩ. AI replies සඳහා Gemini API key එක සකසන්න.';
    else if (prompt.length > 1500) answer = 'Buddy, ප්‍රශ්නය අකුරු 1500කට අඩුවෙන් එවන්න.';
    else {
      try {
        answer = await askGemini(prompt, { apiKey, model });
      } catch (error) {
        console.error('AI request failed:', error.message);
        answer = 'සමාවෙන්න buddy! AI service එකට දැන් සම්බන්ධ වෙන්න බැහැ. පසුව උත්සාහ කරන්න.';
      }
    }
    // An owner may have disabled the group while a request was running.
    if (groups.has(msg.from)) await msg.reply('🤖 Chamod AI\n' + answer);
  } catch {
    console.error('Reply could not be sent.');
  } finally {
    limiter.release();
  }
});
let shuttingDown = false;
async function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  clearQR();
  try { await client.destroy(); } catch {}
  process.exit(code);
}
process.once('SIGINT', () => void shutdown());
process.once('SIGTERM', () => void shutdown());
client.initialize().catch((error) => {
  console.error("Startup error:", error.message || String(error));
  process.exit(1);
});
  console.error('Bot could not start. Check npm installation, browser dependencies and network.');
  process.exit(1);
});
