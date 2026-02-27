'use strict';

const admin = require('firebase-admin');

/**
 * GET /admin/users
 * Lists all users with pagination.
 */
async function listUsers(req, res) {
  try {
    const db = admin.firestore();
    const limit = parseInt(req.query.limit) || 50;
    let query = db.collection('users').limit(limit);

    if (req.query.startAfter) {
      const startDoc = await db.collection('users').doc(req.query.startAfter).get();
      if (startDoc.exists) {
        query = query.startAfter(startDoc);
      }
    }

    const snapshot = await query.get();
    const users = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
    return res.json(users);
  } catch (err) {
    console.error('listUsers error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * PATCH /admin/users/:uid
 * Updates a user's profile fields (role, class, subscriptionActive, etc.).
 */
async function updateUser(req, res) {
  const { uid } = req.params;
  const allowed = ['role', 'class', 'subscriptionActive', 'name', 'phone'];
  const updates = {};

  allowed.forEach(field => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  try {
    updates.updatedAt = admin.firestore.FieldValue.serverTimestamp();
    await admin.firestore().collection('users').doc(uid).update(updates);
    return res.json({ success: true });
  } catch (err) {
    console.error('updateUser error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * POST /admin/seasons
 * Creates a new season.
 */
async function createSeason(req, res) {
  const { year, name, startDate, endDate, classes } = req.body;

  if (!year || !name || !startDate || !endDate || !classes) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const db = admin.firestore();
    const existing = await db.collection('seasons').doc(String(year)).get();
    if (existing.exists) {
      return res.status(409).json({ error: 'Season already exists' });
    }

    await db.collection('seasons').doc(String(year)).set({
      year: Number(year),
      name,
      startDate,
      endDate,
      classes,
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return res.status(201).json({ success: true });
  } catch (err) {
    console.error('createSeason error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * GET /admin/settings
 * Returns admin configuration settings.
 */
async function getSettings(req, res) {
  try {
    const doc = await admin.firestore().collection('adminSettings').doc('default').get();
    if (!doc.exists) {
      return res.json({});
    }
    return res.json(doc.data());
  } catch (err) {
    console.error('getSettings error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * PUT /admin/settings
 * Updates admin configuration settings.
 */
async function updateSettings(req, res) {
  const allowed = ['pointsWin', 'pointsDraw', 'pointsLoss', 'subscriptionPriceMonthly', 'subscriptionPriceAnnual', 'levelingFee'];
  const updates = {};

  allowed.forEach(field => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  try {
    updates.updatedAt = admin.firestore.FieldValue.serverTimestamp();
    await admin.firestore().collection('adminSettings').doc('default').set(updates, { merge: true });
    return res.json({ success: true });
  } catch (err) {
    console.error('updateSettings error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { listUsers, updateUser, createSeason, getSettings, updateSettings };
