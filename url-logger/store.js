const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const LOGS_FILE = path.join(DATA_DIR, 'logs.json');
const BLOCKLIST_FILE = path.join(DATA_DIR, 'blocklist.txt');
const SEEN_FILE = path.join(DATA_DIR, 'seen.txt');

let logs = [];
let blocklist = new Set();
let seenDomains = new Set();

const MAX_LOGS = 10000;

function init() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

  if (fs.existsSync(BLOCKLIST_FILE)) {
    fs.readFileSync(BLOCKLIST_FILE, 'utf8')
      .split('\n')
      .map(l => l.trim().toLowerCase())
      .filter(l => l && !l.startsWith('#'))
      .forEach(d => blocklist.add(d));
  }

  if (fs.existsSync(SEEN_FILE)) {
    fs.readFileSync(SEEN_FILE, 'utf8')
      .split('\n')
      .map(l => l.trim().toLowerCase())
      .filter(Boolean)
      .forEach(d => seenDomains.add(d));
  }

  if (fs.existsSync(LOGS_FILE)) {
    try { logs = JSON.parse(fs.readFileSync(LOGS_FILE, 'utf8')); }
    catch { logs = []; }
  }

  console.log(`Loaded ${blocklist.size} blocked domains, ${seenDomains.size} seen domains, ${logs.length} log entries`);
}

function normalize(domain) {
  return domain.toLowerCase().replace(/\.$/, '');
}

function isBlocked(domain) {
  domain = normalize(domain);
  if (blocklist.has(domain)) return true;
  // Check if a parent domain is blocked (e.g. blocking "ads.com" blocks "x.ads.com")
  const parts = domain.split('.');
  for (let i = 1; i < parts.length - 1; i++) {
    if (blocklist.has(parts.slice(i).join('.'))) return true;
  }
  return false;
}

function logQuery(domain, clientIP) {
  domain = normalize(domain);
  const blocked = isBlocked(domain);
  const isNew = !seenDomains.has(domain) && !blocked;

  if (!seenDomains.has(domain)) {
    seenDomains.add(domain);
    fs.appendFileSync(SEEN_FILE, domain + '\n', 'utf8');
  }

  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    domain,
    clientIP,
    blocked,
    isNew,
  };

  logs.unshift(entry);
  if (logs.length > MAX_LOGS) logs.length = MAX_LOGS;

  scheduleSave();
  return entry;
}

let saveTimer = null;
function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFileSync(LOGS_FILE, JSON.stringify(logs), 'utf8');
  }, 1500);
}

function addToBlocklist(domain) {
  domain = normalize(domain);
  if (blocklist.has(domain)) return;
  blocklist.add(domain);
  fs.appendFileSync(BLOCKLIST_FILE, domain + '\n', 'utf8');
  // Retroactively mark logged entries as blocked
  logs.forEach(l => {
    if (normalize(l.domain) === domain) {
      l.blocked = true;
      l.isNew = false;
    }
  });
  scheduleSave();
}

function removeFromBlocklist(domain) {
  domain = normalize(domain);
  blocklist.delete(domain);
  const contents = [...blocklist].join('\n') + '\n';
  fs.writeFileSync(BLOCKLIST_FILE, contents, 'utf8');
}

function clearLogs() {
  logs = [];
  fs.writeFileSync(LOGS_FILE, '[]', 'utf8');
}

function getLogs({ limit = 200, newOnly = false, blockedOnly = false } = {}) {
  let result = logs;
  if (newOnly) result = result.filter(l => l.isNew);
  if (blockedOnly) result = result.filter(l => l.blocked);
  return result.slice(0, limit);
}

function getStats() {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayISO = todayStart.toISOString();
  const today = logs.filter(l => l.timestamp >= todayISO);
  return {
    totalToday: today.length,
    blockedToday: today.filter(l => l.blocked).length,
    newToday: today.filter(l => l.isNew).length,
    totalDomainsSeen: seenDomains.size,
    totalBlocked: blocklist.size,
  };
}

module.exports = {
  init,
  isBlocked,
  logQuery,
  addToBlocklist,
  removeFromBlocklist,
  clearLogs,
  getLogs,
  getStats,
  getBlocklist: () => [...blocklist].sort(),
};
