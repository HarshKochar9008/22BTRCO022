const fs = require('fs');
const path = require('path');
const { nanoid } = require('nanoid');

function createLogger(options = {}) {
  const logsDir = options.logsDir || __dirname;
  const logFilePath = path.join(logsDir, options.filename || 'app.log');
  const logStream = fs.createWriteStream(logFilePath, { flags: 'a' });

  function writeLog(entry) {
    try {
      logStream.write(JSON.stringify(entry) + '\n');
    } catch (_) {
      
    }
  }

  function loggingMiddleware(req, res, next) {
    const startHr = process.hrtime.bigint();
    const requestId = nanoid(12);
    req.requestId = requestId;
    writeLog({
      ts: new Date().toISOString(),
      level: 'info',
      message: 'request:start',
      requestId,
      method: req.method,
      url: req.originalUrl,
      ip: req.ip || req.connection?.remoteAddress || null
    });
    res.on('finish', () => {
      const endHr = process.hrtime.bigint();
      const durationMs = Number(endHr - startHr) / 1e6;
      writeLog({
        ts: new Date().toISOString(),
        level: 'info',
        message: 'request:finish',
        requestId,
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        durationMs: Math.round(durationMs)
      });
    });
    next();
  }

  function logError(err, req) {
    writeLog({
      ts: new Date().toISOString(),
      level: 'error',
      message: 'request:error',
      requestId: req?.requestId,
      error: err?.message || 'Unknown error',
      stack: err?.stack || undefined
    });
  }

  function logServerStart(info) {
    writeLog({
      ts: new Date().toISOString(),
      level: 'info',
      message: 'server:start',
      ...info
    });
  }

  return { loggingMiddleware, logError, logServerStart };
}

module.exports = { createLogger };


