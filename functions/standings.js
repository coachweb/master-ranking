'use strict';

const admin = require('firebase-admin');

/**
 * POST /standings/compute
 * Recomputes standings for a given year and class.
 * Body: { year, class }
 */
async function compute(req, res) {
  const { year, class: playerClass } = req.body;
  if (!year || !playerClass) {
    return res.status(400).json({ error: 'Missing year or class' });
  }
  try {
    const result = await computeStandings(year, playerClass);
    return res.json({ success: true, updated: result.length });
  } catch (err) {
    console.error('compute standings error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * GET /standings/:year/:class
 * Returns standings for a given year and class.
 */
async function getStandings(req, res) {
  const { year, class: playerClass } = req.params;
  try {
    const db = admin.firestore();
    const docs = await db.collection('standings')
      .where('year', '==', Number(year))
      .where('class', '==', playerClass)
      .orderBy('points', 'desc')
      .get();

    const standings = docs.docs.map((doc, index) => ({
      rank: index + 1,
      ...doc.data()
    }));

    return res.json(standings);
  } catch (err) {
    console.error('getStandings error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Core standings computation logic.
 * Aggregates results for enrolled players and computes points.
 */
async function computeStandings(year, playerClass) {
  const db = admin.firestore();

  // Get settings for points configuration
  const settingsDoc = await db.collection('adminSettings').doc('default').get();
  const settings = settingsDoc.exists ? settingsDoc.data() : {};
  const pointsWin = settings.pointsWin || 3;
  const pointsDraw = settings.pointsDraw || 1;
  const pointsLoss = settings.pointsLoss || 0;

  // Get all enrollments for the year and class
  const enrollments = await db.collection('enrollments')
    .where('year', '==', Number(year))
    .where('class', '==', playerClass)
    .get();

  const playerStats = {};
  enrollments.docs.forEach(doc => {
    const { uid, name } = doc.data();
    playerStats[uid] = {
      uid,
      name,
      year: Number(year),
      class: playerClass,
      wins: 0,
      losses: 0,
      draws: 0,
      points: 0,
      matchesPlayed: 0
    };
  });

  // Get all results for this year and class
  const results = await db.collection('results')
    .where('year', '==', Number(year))
    .where('class', '==', playerClass)
    .get();

  results.docs.forEach(doc => {
    const { winnerId, loserId, isDraw, playerA, playerB } = doc.data();

    if (isDraw) {
      if (playerStats[playerA]) {
        playerStats[playerA].draws += 1;
        playerStats[playerA].points += pointsDraw;
        playerStats[playerA].matchesPlayed += 1;
      }
      if (playerStats[playerB]) {
        playerStats[playerB].draws += 1;
        playerStats[playerB].points += pointsDraw;
        playerStats[playerB].matchesPlayed += 1;
      }
    } else {
      if (playerStats[winnerId]) {
        playerStats[winnerId].wins += 1;
        playerStats[winnerId].points += pointsWin;
        playerStats[winnerId].matchesPlayed += 1;
      }
      if (playerStats[loserId]) {
        playerStats[loserId].losses += 1;
        playerStats[loserId].points += pointsLoss;
        playerStats[loserId].matchesPlayed += 1;
      }
    }
  });

  // Write standings to Firestore
  const batch = db.batch();
  const standingId = `${year}_${playerClass}`;

  // Delete existing standings for this year/class
  const existing = await db.collection('standings')
    .where('year', '==', Number(year))
    .where('class', '==', playerClass)
    .get();
  existing.docs.forEach(doc => batch.delete(doc.ref));

  // Write new standings
  const statsArray = Object.values(playerStats);
  statsArray.sort((a, b) => b.points - a.points || b.wins - a.wins);

  statsArray.forEach((stats, index) => {
    const docRef = db.collection('standings').doc(`${standingId}_${stats.uid}`);
    batch.set(docRef, {
      ...stats,
      rank: index + 1,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });

  await batch.commit();
  return statsArray;
}

module.exports = { compute, getStandings, computeStandings };
