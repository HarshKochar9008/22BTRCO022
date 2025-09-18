const express = require('express');
const cors = require('cors');
const { nanoid } = require('nanoid');
const path = require('path');
const { createLogger } = require('../LoggingMiddleware/express/logger');

const app = express();
const PORT = process.env.PORT || 5000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

const { loggingMiddleware, logError, logServerStart } = createLogger({ logsDir: __dirname, filename: 'app.log' });

app.use(cors());
app.use(express.json());
app.use(loggingMiddleware);

const shortcodeToRecord = new Map();
const idToClicks = new Map();

function isValidUrl(candidate) {
  try {
    new URL(candidate);
    return true;
  } catch {
    return false;
  }
}

function purgeExpiredRecords() {
  const nowMs = Date.now();
  for (const [code, record] of shortcodeToRecord.entries()) {
    if (new Date(record.expiryDate).getTime() < nowMs) {
      shortcodeToRecord.delete(code);
      idToClicks.delete(record.id);
    }
  }
}

setInterval(purgeExpiredRecords, 60 * 1000);

function parsePositiveInt(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const n = parseInt(value, 10);
  if (Number.isNaN(n) || n <= 0) return undefined;
  return n;
}

app.post('/api/shorten', (req, res) => {
  const { urls } = req.body;
  if (!Array.isArray(urls) || urls.length === 0 || urls.length > 5) {
    return res.status(400).json({ error: 'Provide 1-5 urls array' });
  }

  const results = [];
  for (const entry of urls) {
    const { originalUrl, validityPeriod, shortcode } = entry || {};
    if (!isValidUrl(originalUrl)) {
      return res.status(400).json({ error: `Invalid URL: ${originalUrl}` });
    }

    const ttlMinutes = parsePositiveInt(validityPeriod) ?? 30;
    const createdAt = new Date();
    const expiryDate = new Date(createdAt.getTime() + ttlMinutes * 60 * 1000);

    if (shortcode && !/^[a-zA-Z0-9_-]{3,20}$/.test(shortcode)) {
      return res.status(400).json({ error: 'Invalid shortcode format' });
    }
    let code = shortcode && /^[a-zA-Z0-9_-]{3,20}$/.test(shortcode) ? shortcode : nanoid(6);
    if (shortcode && shortcodeToRecord.has(code)) {
      return res.status(409).json({ error: 'Shortcode already exists' });
    }
    while (shortcodeToRecord.has(code)) {
      code = nanoid(7);
    }

    const id = nanoid(10);
    const record = {
      id,
      originalUrl,
      shortcode: code,
      createdAt: createdAt.toISOString(),
      expiryDate: expiryDate.toISOString(),
      clickCount: 0
    };

    shortcodeToRecord.set(code, record);
    idToClicks.set(id, []);

    results.push({
      ...record,
      shortenedUrl: `${BASE_URL}/r/${code}`
    });
  }

  return res.status(201).json({ items: results });
});

app.post('/shorturis', (req, res) => {
  const { url, validity, shortcode } = req.body || {};

  if (!isValidUrl(url)) {
    return res.status(400).json({ error: 'Invalid or missing url' });
  }

  const ttlMinutes = parsePositiveInt(validity) ?? 30; 
  const createdAt = new Date();
  const expiryDate = new Date(createdAt.getTime() + ttlMinutes * 60 * 1000);

  if (shortcode && !/^[a-zA-Z0-9_-]{3,20}$/.test(shortcode)) {
    return res.status(400).json({ error: 'Invalid shortcode format' });
  }
  let code = shortcode && /^[a-zA-Z0-9_-]{3,20}$/.test(shortcode) ? shortcode : nanoid(6);
  if (shortcode && shortcodeToRecord.has(code)) {
    return res.status(409).json({ error: 'Shortcode already exists' });
  }
  while (shortcodeToRecord.has(code)) {
    code = nanoid(7);
  }

  const id = nanoid(10);
  const record = {
    id,
    originalUrl: url,
    shortcode: code,
    createdAt: createdAt.toISOString(),
    expiryDate: expiryDate.toISOString(),
    clickCount: 0
  };

  shortcodeToRecord.set(code, record);
  idToClicks.set(id, []);

  return res.status(201).json({
    shortLink: `${BASE_URL}/${code}`,
    expiry: expiryDate.toISOString()
  });
});

app.get('/r/:code', (req, res) => {
  const { code } = req.params;
  const rec = shortcodeToRecord.get(code);
  if (!rec) return res.status(404).json({ error: 'Shortcode not found' });

  const now = new Date();
  if (new Date(rec.expiryDate).getTime() < now.getTime()) {
    shortcodeToRecord.delete(code);
    idToClicks.delete(rec.id);
    return res.status(410).json({ error: 'Link expired' });
  }

  rec.clickCount += 1;
  const click = {
    ts: now.toISOString(),
    referer: req.get('referer') || null,
    userAgent: req.get('user-agent') || null,
    ip: req.ip || req.connection?.remoteAddress || null
  };
  idToClicks.get(rec.id)?.push(click);

  res.redirect(rec.originalUrl);
});

app.get('/:code', (req, res, next) => {
  const reserved = new Set(['api', 'r']);
  const { code } = req.params;
  if (reserved.has(code)) return next();
  req.params.code = code;
  const rec = shortcodeToRecord.get(code);
  if (!rec) return res.status(404).json({ error: 'Shortcode not found' });

  const now = new Date();
  if (new Date(rec.expiryDate).getTime() < now.getTime()) {
    shortcodeToRecord.delete(code);
    idToClicks.delete(rec.id);
    return res.status(410).json({ error: 'Link expired' });
  }

  rec.clickCount += 1;
  const click = {
    ts: now.toISOString(),
    referer: req.get('referer') || null,
    userAgent: req.get('user-agent') || null,
    ip: req.ip || req.connection?.remoteAddress || null
  };
  idToClicks.get(rec.id)?.push(click);

  res.redirect(rec.originalUrl);
});

app.get('/api/stats', (_req, res) => {
  const items = Array.from(shortcodeToRecord.values()).map(r => ({
    ...r,
    clickData: idToClicks.get(r.id) || []
  }));
  res.json({ items });
});

app.use((err, req, res, _next) => {
  logError(err, req);
  const status = err.statusCode || 500;
  res.status(status).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  logServerStart({ port: PORT, baseUrl: BASE_URL });
});


