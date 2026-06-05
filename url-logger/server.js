const os = require('os');
const store = require('./store');
const { startDNSProxy } = require('./dns-proxy');
const { startWebServer } = require('./api');

const DNS_PORT = parseInt(process.env.DNS_PORT) || 53;
const WEB_PORT = parseInt(process.env.WEB_PORT) || 3000;
const UPSTREAM_DNS = process.env.UPSTREAM_DNS || '1.1.1.1';

const line = '─'.repeat(52);
console.log(line);
console.log('  URL Logger  |  DNS monitor + blocker');
console.log(line);

store.init();
startDNSProxy(DNS_PORT, UPSTREAM_DNS);
startWebServer(WEB_PORT);

// Print local IPs so user knows what to enter on the phone
const localIPs = Object.values(os.networkInterfaces())
  .flat()
  .filter(a => a.family === 'IPv4' && !a.internal)
  .map(a => a.address);

console.log(`\nDNS proxy   → port ${DNS_PORT} (UDP)`);
console.log(`Dashboard   → http://localhost:${WEB_PORT}`);
console.log(`Upstream    → ${UPSTREAM_DNS}`);
console.log('\nYour machine IPs:');
localIPs.forEach(ip => console.log(`  ${ip}`));
console.log('\n── Phone setup ──────────────────────────────────');
console.log('Android : Settings → WiFi → long-press network → Modify');
console.log('          IP settings: Static → DNS 1: <your IP above>');
console.log('iOS     : Settings → WiFi → (i) → Configure DNS → Manual');
console.log('          Add server: <your IP above>');
console.log(line + '\n');
