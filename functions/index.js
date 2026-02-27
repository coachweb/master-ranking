'use strict';

const functions = require('firebase-functions');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

admin.initializeApp();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

// General API rate limiter: 100 requests per 15 minutes per IP
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

// Strict limiter for payment and auth-sensitive endpoints: 20 per 15 minutes
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

app.use(apiLimiter);

// Auth middleware: verifies Firebase ID token
async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer (.+)$/);
  if (!match) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }
  try {
    const decoded = await admin.auth().verifyIdToken(match[1]);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid authorization token' });
  }
}

// Admin middleware: checks admin role in Firestore
async function requireAdmin(req, res, next) {
  const db = admin.firestore();
  const userDoc = await db.collection('users').doc(req.user.uid).get();
  if (!userDoc.exists || userDoc.data().role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

// Import route handlers
const pagseguro = require('./pagseguro');
const subscriptions = require('./subscriptions');
const standings = require('./standings');
const adminRoutes = require('./admin');

// Payment routes
app.post('/payments/create', strictLimiter, authenticate, pagseguro.createPayment);
app.post('/payments/webhook', pagseguro.webhook);

// Subscription routes
app.post('/subscriptions/activate', strictLimiter, authenticate, requireAdmin, subscriptions.activate);
app.post('/subscriptions/revoke', strictLimiter, authenticate, requireAdmin, subscriptions.revoke);
app.get('/subscriptions/status', authenticate, subscriptions.getStatus);

// Standings routes
app.post('/standings/compute', strictLimiter, authenticate, requireAdmin, standings.compute);
app.get('/standings/:year/:class', standings.getStandings);

// Admin routes
app.get('/admin/users', authenticate, requireAdmin, adminRoutes.listUsers);
app.patch('/admin/users/:uid', strictLimiter, authenticate, requireAdmin, adminRoutes.updateUser);
app.post('/admin/seasons', strictLimiter, authenticate, requireAdmin, adminRoutes.createSeason);
app.get('/admin/settings', authenticate, requireAdmin, adminRoutes.getSettings);
app.put('/admin/settings', strictLimiter, authenticate, requireAdmin, adminRoutes.updateSettings);

// Export the Express app as a Cloud Function
exports.api = functions.https.onRequest(app);

// Scheduled: check subscription expiry daily at midnight
exports.checkSubscriptionExpiry = functions.pubsub
  .schedule('0 0 * * *')
  .timeZone('America/Sao_Paulo')
  .onRun(async () => {
    await subscriptions.checkExpiry();
    return null;
  });
