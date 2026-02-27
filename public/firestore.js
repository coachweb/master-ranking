// Firestore CRUD operations

let db;

function initFirestore() {
  db = firebase.firestore();
  if (USE_EMULATORS) {
    db.useEmulator('localhost', 8080);
  }
}

// ── Users ────────────────────────────────────────────────────────────────────

async function createUserDocument(uid, data) {
  await db.collection('users').doc(uid).set(data);
}

async function getUserDocument(uid) {
  const doc = await db.collection('users').doc(uid).get();
  return doc.exists ? { uid: doc.id, ...doc.data() } : null;
}

async function updateUserDocument(uid, data) {
  await db.collection('users').doc(uid).update({
    ...data,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function getAllUsers() {
  const snap = await db.collection('users').get();
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
}

// ── Seasons ──────────────────────────────────────────────────────────────────

async function getSeasons() {
  const snap = await db.collection('seasons').orderBy('year', 'desc').get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function getActiveSeason() {
  const snap = await db.collection('seasons').where('status', '==', 'active').limit(1).get();
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
}

// ── Enrollments ──────────────────────────────────────────────────────────────

async function enrollInSeason(uid, year, playerClass, name) {
  const existing = await db.collection('enrollments')
    .where('uid', '==', uid)
    .where('year', '==', year)
    .get();
  if (!existing.empty) throw new Error('Já inscrito nesta temporada.');

  await db.collection('enrollments').add({
    uid,
    year,
    class: playerClass,
    name,
    enrolledAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function getUserEnrollments(uid) {
  const snap = await db.collection('enrollments').where('uid', '==', uid).get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ── Matches ──────────────────────────────────────────────────────────────────

async function scheduleMatch(data) {
  return db.collection('matches').add({
    ...data,
    status: 'pending',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function getMatchesForUser(uid) {
  const [asA, asB] = await Promise.all([
    db.collection('matches').where('playerA', '==', uid).orderBy('scheduledAt', 'desc').get(),
    db.collection('matches').where('playerB', '==', uid).orderBy('scheduledAt', 'desc').get()
  ]);

  const matches = new Map();
  [...asA.docs, ...asB.docs].forEach(d => matches.set(d.id, { id: d.id, ...d.data() }));
  return Array.from(matches.values()).sort((a, b) => {
    const ta = a.scheduledAt ? a.scheduledAt.seconds : 0;
    const tb = b.scheduledAt ? b.scheduledAt.seconds : 0;
    return tb - ta;
  });
}

async function confirmMatch(matchId) {
  await db.collection('matches').doc(matchId).update({
    status: 'confirmed',
    confirmedAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function cancelMatch(matchId) {
  await db.collection('matches').doc(matchId).update({
    status: 'cancelled',
    cancelledAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function getMatch(matchId) {
  const doc = await db.collection('matches').doc(matchId).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

// ── Results ──────────────────────────────────────────────────────────────────

async function submitResult(data) {
  return db.collection('results').add({
    ...data,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}

async function getResultsForMatch(matchId) {
  const snap = await db.collection('results').where('matchId', '==', matchId).get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ── Standings ─────────────────────────────────────────────────────────────────

async function getStandings(year, playerClass) {
  const snap = await db.collection('standings')
    .where('year', '==', Number(year))
    .where('class', '==', playerClass)
    .orderBy('points', 'desc')
    .get();
  return snap.docs.map((d, i) => ({ rank: i + 1, id: d.id, ...d.data() }));
}

// ── Leveling Slots ────────────────────────────────────────────────────────────

async function getLevelingSlots() {
  const now = firebase.firestore.Timestamp.now();
  const snap = await db.collection('levelingSlots')
    .where('available', '==', true)
    .where('startAt', '>', now)
    .orderBy('startAt', 'asc')
    .get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function bookLevelingSlot(slotId, uid, name) {
  const slotRef = db.collection('levelingSlots').doc(slotId);
  return db.runTransaction(async txn => {
    const slot = await txn.get(slotRef);
    if (!slot.exists || !slot.data().available) {
      throw new Error('Horário não disponível.');
    }
    txn.update(slotRef, { available: false });
    txn.set(db.collection('levelingSessions').doc(), {
      slotId,
      uid,
      name,
      status: 'scheduled',
      bookedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  });
}

async function getUserLevelingSession(uid) {
  const snap = await db.collection('levelingSessions')
    .where('uid', '==', uid)
    .where('status', '==', 'scheduled')
    .limit(1)
    .get();
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
}

// ── Admin Settings ────────────────────────────────────────────────────────────

async function getAdminSettings() {
  const doc = await db.collection('adminSettings').doc('default').get();
  return doc.exists ? doc.data() : {};
}

async function updateAdminSettings(settings) {
  await db.collection('adminSettings').doc('default').set({
    ...settings,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
}

// ── Subscriptions ─────────────────────────────────────────────────────────────

async function getSubscription(uid) {
  const doc = await db.collection('subscriptions').doc(uid).get();
  return doc.exists ? doc.data() : null;
}

async function getPaymentHistory(uid) {
  const snap = await db.collection('payments')
    .where('uid', '==', uid)
    .orderBy('createdAt', 'desc')
    .limit(10)
    .get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
