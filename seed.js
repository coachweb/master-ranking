/**
 * Seed script for initial data setup.
 * Run with: node seed.js
 *
 * Requires GOOGLE_APPLICATION_CREDENTIALS environment variable to be set,
 * or run inside Firebase emulator environment.
 */

const admin = require('firebase-admin');

// Initialize admin SDK (uses GOOGLE_APPLICATION_CREDENTIALS or emulator)
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

async function seed() {
  console.log('Seeding initial data...');

  // Admin settings
  await db.collection('adminSettings').doc('default').set({
    pointsWin: 3,
    pointsDraw: 1,
    pointsLoss: 0,
    subscriptionPriceMonthly: 4990, // cents (R$49,90)
    subscriptionPriceAnnual: 49900, // cents (R$499,00)
    levelingFee: 0,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });

  // Current season
  const year = new Date().getFullYear();
  await db.collection('seasons').doc(String(year)).set({
    year,
    name: `Temporada ${year}`,
    status: 'active',
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
    classes: ['A', 'B', 'C', 'D'],
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });

  console.log('Seed completed successfully.');
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
