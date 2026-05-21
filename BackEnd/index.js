require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ──────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json());

// ── Request Logger ───────────────────────────────────────────
app.use((req, res, next) => {
  res.on('finish', () => {
    const icon = res.statusCode >= 400 ? '❌' : '✅';
    console.log(`${icon} ${req.method} ${req.path} [${res.statusCode}]`);
  });
  next();
});

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',      require('./src/routes/auth'));
app.use('/api/nutrition', require('./src/routes/nutrition'));
app.use('/api/hydration', require('./src/routes/hydration'));
app.use('/api/exercise',  require('./src/routes/exercise'));
app.use('/api/donation',  require('./src/routes/donation'));
app.use('/api/dashboard', require('./src/routes/dashboard'));

// ── Health check ────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ── Start ────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ TrackingSehat Backend running on http://localhost:${PORT}`);
});
