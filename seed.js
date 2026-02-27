/**
 * seed.js – Reference script to initialize Firebase Firestore with sample data.
 * Run once locally with Node.js + firebase-admin to bootstrap the database.
 *
 * Usage:
 *   npm install firebase-admin
 *   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json node seed.js
 */

const admin = require('firebase-admin');

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
  projectId: 'YOUR_PROJECT_ID'
});

const db = admin.firestore();

async function seed() {
  console.log('🌱 Starting seed...');

  // ── Admin Settings ──────────────────────────────────────────────────────────
  await db.collection('adminSettings').doc('default').set({
    pagSeguroEmail:     'pagamentos@seuclub.com.br',
    monthlyPrice:       49.90,
    annualPrice:        499.00,
    currentSeason:      2026,
    matchConfirmHours:  48,
    updatedAt:          admin.firestore.FieldValue.serverTimestamp()
  });
  console.log('✓ adminSettings');

  // ── Current Season ───────────────────────────────────────────────────────────
  await db.collection('seasons').doc('2026').set({
    year:            2026,
    name:            'Temporada 2026',
    status:          'active',
    enrollmentStart: new Date('2026-01-01'),
    enrollmentEnd:   new Date('2026-02-28'),
    seasonStart:     new Date('2026-03-01'),
    seasonEnd:       new Date('2026-11-30'),
    classes:         ['A', 'B', 'C', 'D'],
    createdAt:       admin.firestore.FieldValue.serverTimestamp()
  });
  console.log('✓ seasons/2026');

  // ── Admin User ───────────────────────────────────────────────────────────────
  // NOTE: Create the Auth user manually in Firebase Console first, then
  // copy the UID here.
  const adminUid = 'REPLACE_WITH_ADMIN_UID';
  await db.collection('users').doc(adminUid).set({
    uid:       adminUid,
    name:      'Administrador',
    email:     'admin@seuclub.com.br',
    phone:     '(11) 99999-0000',
    cpf:       '000.000.000-00',
    class:     'A',
    role:      'admin',
    status:    'active',
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });
  console.log('✓ users/admin');

  // ── Leveling Slots (sample) ──────────────────────────────────────────────────
  const slots = [
    { date: '2026-03-08', time: '09:00', maxPlayers: 4, bookedBy: [], status: 'open' },
    { date: '2026-03-08', time: '11:00', maxPlayers: 4, bookedBy: [], status: 'open' },
    { date: '2026-03-15', time: '09:00', maxPlayers: 4, bookedBy: [], status: 'open' },
    { date: '2026-03-15', time: '11:00', maxPlayers: 4, bookedBy: [], status: 'open' }
  ];
  for (const slot of slots) {
    await db.collection('levelingSlots').add({
      ...slot,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }
  console.log('✓ levelingSlots (4 sample slots)');

  // ── Initial Standings (empty placeholders) ───────────────────────────────────
  for (const cls of ['A', 'B', 'C', 'D']) {
    await db.collection('standings').doc(`2026_${cls}`).set({
      year:      2026,
      class:     cls,
      players:   [],
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }
  console.log('✓ standings (A/B/C/D)');

  console.log('\n✅ Seed complete! Open Firebase Console to verify the data.');
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
