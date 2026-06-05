const express = require('express');
const cors = require('cors');
const path = require('path');
const store = require('./store');

function startWebServer(port) {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/api/logs', (req, res) => {
    const limit = parseInt(req.query.limit) || 200;
    const newOnly = req.query.filter === 'new';
    const blockedOnly = req.query.filter === 'blocked';
    res.json(store.getLogs({ limit, newOnly, blockedOnly }));
  });

  app.get('/api/stats', (_req, res) => {
    res.json(store.getStats());
  });

  app.get('/api/blocklist', (_req, res) => {
    res.json(store.getBlocklist());
  });

  app.post('/api/block', (req, res) => {
    const { domain } = req.body;
    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({ error: 'domain required' });
    }
    store.addToBlocklist(domain.trim());
    res.json({ success: true });
  });

  app.delete('/api/block/:domain', (req, res) => {
    store.removeFromBlocklist(req.params.domain);
    res.json({ success: true });
  });

  app.delete('/api/logs', (_req, res) => {
    store.clearLogs();
    res.json({ success: true });
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`Dashboard → http://localhost:${port}`);
  });

  return app;
}

module.exports = { startWebServer };
