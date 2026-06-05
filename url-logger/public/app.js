let currentFilter = 'all';

async function api(path, opts = {}) {
  const res = await fetch(path, opts);
  return res.json();
}

async function refreshStats() {
  const s = await api('/api/stats');
  document.getElementById('stat-total').textContent         = s.totalToday;
  document.getElementById('stat-blocked').textContent       = s.blockedToday;
  document.getElementById('stat-new').textContent           = s.newToday;
  document.getElementById('stat-seen').textContent          = s.totalDomainsSeen;
  document.getElementById('stat-blocklist-count').textContent = s.totalBlocked;
}

async function refreshLogs() {
  const logs = await api(`/api/logs?limit=300&filter=${currentFilter}`);
  const tbody = document.getElementById('log-body');

  if (!logs.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty">
      No queries yet — configure your phone's DNS to this machine's IP.
    </td></tr>`;
    return;
  }

  tbody.innerHTML = logs.map(l => {
    const time = new Date(l.timestamp).toLocaleTimeString();
    const badge = l.blocked
      ? '<span class="badge blocked">blocked</span>'
      : l.isNew
        ? '<span class="badge new">new</span>'
        : '<span class="badge allowed">allowed</span>';

    const action = l.blocked
      ? `<button class="btn sm danger" onclick="unblock('${esc(l.domain)}')">Unblock</button>`
      : `<button class="btn sm" onclick="block('${esc(l.domain)}')">Block</button>`;

    return `<tr>
      <td class="domain">${esc(l.domain)}</td>
      <td class="ip">${esc(l.clientIP)}</td>
      <td class="time">${time}</td>
      <td>${badge}</td>
      <td>${action}</td>
    </tr>`;
  }).join('');
}

async function refreshBlocklist() {
  const list = await api('/api/blocklist');
  const container = document.getElementById('bl-items');
  document.getElementById('bl-count').textContent = `${list.length} entries`;

  if (!list.length) {
    container.innerHTML = '<p class="empty">No blocked domains yet.</p>';
    return;
  }
  container.innerHTML = list.map(d => `
    <div class="bl-row">
      <span>${esc(d)}</span>
      <button class="btn sm danger" onclick="unblock('${esc(d)}')">✕</button>
    </div>
  `).join('');
}

async function block(domain) {
  await api('/api/block', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ domain }),
  });
  refresh();
}

async function unblock(domain) {
  await api(`/api/block/${encodeURIComponent(domain)}`, { method: 'DELETE' });
  refresh();
}

async function blockFromInput() {
  const input = document.getElementById('bl-input');
  const domain = input.value.trim();
  if (!domain) return;
  await block(domain);
  input.value = '';
}

async function clearLogs() {
  if (!confirm('Clear all query logs?')) return;
  await api('/api/logs', { method: 'DELETE' });
  refresh();
}

function setFilter(btn, filter) {
  currentFilter = filter;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  refreshLogs();
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function refresh() {
  return Promise.all([refreshStats(), refreshLogs(), refreshBlocklist()]);
}

refresh();
setInterval(refresh, 3000);
