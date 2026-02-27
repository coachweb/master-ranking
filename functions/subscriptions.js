'use strict';

const admin = require('firebase-admin');

/**
 * Activate subscription for a user.
 * Sets subscriptionActive=true and calculates expiry based on plan.
 */
async function activateForUid(uid, plan) {
  const db = admin.firestore();
  const now = new Date();
  const expiresAt = new Date(now);

  if (plan === 'annual') {
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);
  } else {
    expiresAt.setMonth(expiresAt.getMonth() + 1);
  }

  const batch = db.batch();

  batch.set(
    db.collection('subscriptions').doc(uid),
    {
      uid,
      plan,
      activatedAt: admin.firestore.FieldValue.serverTimestamp(),
      expiresAt: admin.firestore.Timestamp.fromDate(expiresAt),
      active: true
    },
    { merge: true }
  );

  batch.update(db.collection('users').doc(uid), {
    subscriptionActive: true,
    subscriptionPlan: plan,
    subscriptionExpiresAt: admin.firestore.Timestamp.fromDate(expiresAt)
  });

  await batch.commit();
}

/**
 * POST /subscriptions/activate
 * Admin-only endpoint to manually activate a subscription.
 */
async function activate(req, res) {
  const { uid, plan } = req.body;
  if (!uid || !plan) {
    return res.status(400).json({ error: 'Missing uid or plan' });
  }
  try {
    await activateForUid(uid, plan);
    return res.json({ success: true });
  } catch (err) {
    console.error('activate error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * POST /subscriptions/revoke
 * Admin-only endpoint to revoke a subscription.
 */
async function revoke(req, res) {
  const { uid } = req.body;
  if (!uid) {
    return res.status(400).json({ error: 'Missing uid' });
  }
  try {
    const db = admin.firestore();
    const batch = db.batch();

    batch.update(db.collection('subscriptions').doc(uid), {
      active: false,
      revokedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    batch.update(db.collection('users').doc(uid), {
      subscriptionActive: false
    });

    await batch.commit();
    return res.json({ success: true });
  } catch (err) {
    console.error('revoke error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * GET /subscriptions/status
 * Returns current user's subscription status.
 */
async function getStatus(req, res) {
  const uid = req.user.uid;
  try {
    const subDoc = await admin.firestore().collection('subscriptions').doc(uid).get();
    if (!subDoc.exists) {
      return res.json({ active: false });
    }
    const data = subDoc.data();
    return res.json({
      active: data.active || false,
      plan: data.plan,
      expiresAt: data.expiresAt ? data.expiresAt.toDate().toISOString() : null
    });
  } catch (err) {
    console.error('getStatus error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Scheduled job: check and revoke expired subscriptions.
 */
async function checkExpiry() {
  const db = admin.firestore();
  const now = admin.firestore.Timestamp.now();

  const expiredQuery = await db.collection('subscriptions')
    .where('active', '==', true)
    .where('expiresAt', '<=', now)
    .get();

  const batch = db.batch();

  expiredQuery.docs.forEach(doc => {
    const uid = doc.id;
    batch.update(doc.ref, { active: false });
    batch.update(db.collection('users').doc(uid), { subscriptionActive: false });
  });

  if (!expiredQuery.empty) {
    await batch.commit();
    console.log(`Revoked ${expiredQuery.size} expired subscriptions.`);
  }
}

module.exports = { activate, revoke, getStatus, checkExpiry, activateForUid };
