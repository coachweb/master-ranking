/* js/firestore.js – Firestore CRUD helpers for all collections */

const Firestore = (() => {

  // ──────────────────────────────────────────────
  // USERS
  // ──────────────────────────────────────────────

  async function getUser(uid) {
    const snap = await db.collection('users').doc(uid).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  }

  async function updateUser(uid, data) {
    await db.collection('users').doc(uid).update({
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  async function getAllUsers() {
    const snap = await db.collection('users').orderBy('name').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  // ──────────────────────────────────────────────
  // SEASONS
  // ──────────────────────────────────────────────

  async function getSeasons() {
    const snap = await db.collection('seasons').orderBy('year', 'desc').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function getSeason(year) {
    const snap = await db.collection('seasons').where('year', '==', year).limit(1).get();
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() };
  }

  async function createSeason(data) {
    const ref = await db.collection('seasons').add({
      ...data,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return ref.id;
  }

  // ──────────────────────────────────────────────
  // ENROLLMENTS
  // ──────────────────────────────────────────────

  async function enrollInSeason(uid, data) {
    const ref = await db.collection('enrollments').add({
      uid,
      ...data,
      status:    'pending',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return ref.id;
  }

  async function getMyEnrollments(uid) {
    const snap = await db.collection('enrollments')
      .where('uid', '==', uid)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function getAllEnrollments() {
    const snap = await db.collection('enrollments')
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  // ──────────────────────────────────────────────
  // MATCHES
  // ──────────────────────────────────────────────

  async function scheduleMatch(data) {
    const ref = await db.collection('matches').add({
      ...data,
      status:    'pending',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return ref.id;
  }

  async function getMyMatches(uid) {
    const [asP1, asP2] = await Promise.all([
      db.collection('matches').where('player1Id', '==', uid).orderBy('createdAt', 'desc').get(),
      db.collection('matches').where('player2Id', '==', uid).orderBy('createdAt', 'desc').get()
    ]);
    const docs = [...asP1.docs, ...asP2.docs];
    // Deduplicate (shouldn't overlap, but just in case)
    const seen = new Set();
    return docs
      .filter(d => { if (seen.has(d.id)) return false; seen.add(d.id); return true; })
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  }

  async function getAllMatches() {
    const snap = await db.collection('matches').orderBy('createdAt', 'desc').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function confirmMatch(matchId) {
    await db.collection('matches').doc(matchId).update({
      status:      'confirmed',
      confirmedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  async function updateMatch(matchId, data) {
    await db.collection('matches').doc(matchId).update({
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  // ──────────────────────────────────────────────
  // RESULTS
  // ──────────────────────────────────────────────

  async function submitResult(data) {
    const ref = await db.collection('results').add({
      ...data,
      status:    'pending',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    // Mark match as awaiting approval
    if (data.matchId) {
      await db.collection('matches').doc(data.matchId).update({
        status: 'result_submitted',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    return ref.id;
  }

  async function getMatchResult(matchId) {
    const snap = await db.collection('results').where('matchId', '==', matchId).limit(1).get();
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() };
  }

  async function getPendingResults() {
    const snap = await db.collection('results').where('status', '==', 'pending').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  // ──────────────────────────────────────────────
  // STANDINGS
  // ──────────────────────────────────────────────

  async function getStandings(year, classType) {
    const snap = await db.collection('standings')
      .where('year', '==', year)
      .where('playerClass', '==', classType)
      .orderBy('points', 'desc')
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function updateStandings(year, classType, data) {
    const docId = `${year}_${classType}`;
    await db.collection('standings').doc(docId).set({
      year,
      playerClass: classType,
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  // ──────────────────────────────────────────────
  // PAYMENTS
  // ──────────────────────────────────────────────

  async function createPayment(data) {
    const ref = await db.collection('payments').add({
      ...data,
      status:    'pending',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return ref.id;
  }

  async function getMyPayments(uid) {
    const snap = await db.collection('payments')
      .where('uid', '==', uid)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function updatePaymentStatus(paymentId, status) {
    await db.collection('payments').doc(paymentId).update({
      status,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  async function getAllPayments() {
    const snap = await db.collection('payments').orderBy('createdAt', 'desc').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  // ──────────────────────────────────────────────
  // LEVELING SLOTS
  // ──────────────────────────────────────────────

  async function getLevelingSlots() {
    const snap = await db.collection('levelingSlots').orderBy('date').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function bookLevelingSlot(uid, slotId) {
    const slotRef  = db.collection('levelingSlots').doc(slotId);
    const bookRef  = db.collection('levelingBookings');

    await db.runTransaction(async t => {
      const slotDoc = await t.get(slotRef);
      if (!slotDoc.exists) throw new Error('Slot não encontrado.');
      const slot = slotDoc.data();
      if ((slot.bookedCount || 0) >= (slot.maxSpots || 1)) {
        throw new Error('Este horário já está cheio.');
      }
      t.update(slotRef, {
        bookedCount: firebase.firestore.FieldValue.increment(1)
      });
      t.set(bookRef.doc(), {
        uid,
        slotId,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
  }

  async function createLevelingSlot(data) {
    const ref = await db.collection('levelingSlots').add({
      ...data,
      bookedCount: 0,
      createdAt:   firebase.firestore.FieldValue.serverTimestamp()
    });
    return ref.id;
  }

  // ──────────────────────────────────────────────
  // LEVELING SESSIONS
  // ──────────────────────────────────────────────

  async function getLevelingSessions() {
    const snap = await db.collection('levelingSessions').orderBy('createdAt', 'desc').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async function createLevelingSession(data) {
    const ref = await db.collection('levelingSessions').add({
      ...data,
      status:    'pending',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return ref.id;
  }

  // ──────────────────────────────────────────────
  // ADMIN SETTINGS
  // ──────────────────────────────────────────────

  async function getAdminSettings() {
    const snap = await db.collection('adminSettings').doc('main').get();
    return snap.exists ? { id: snap.id, ...snap.data() } : {};
  }

  async function updateAdminSettings(data) {
    await db.collection('adminSettings').doc('main').set({
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  // ──────────────────────────────────────────────
  // SUBSCRIPTIONS
  // ──────────────────────────────────────────────

  async function getSubscription(uid) {
    const snap = await db.collection('subscriptions').doc(uid).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  }

  async function createSubscription(data) {
    const uid = data.uid;
    if (!uid) throw new Error('uid is required for createSubscription');
    await db.collection('subscriptions').doc(uid).set({
      ...data,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  async function updateSubscription(uid, data) {
    await db.collection('subscriptions').doc(uid).update({
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  // ──────────────────────────────────────────────
  return {
    // Users
    getUser, updateUser, getAllUsers,
    // Seasons
    getSeasons, getSeason, createSeason,
    // Enrollments
    enrollInSeason, getMyEnrollments, getAllEnrollments,
    // Matches
    scheduleMatch, getMyMatches, getAllMatches, confirmMatch, updateMatch,
    // Results
    submitResult, getMatchResult, getPendingResults,
    // Standings
    getStandings, updateStandings,
    // Payments
    createPayment, getMyPayments, updatePaymentStatus, getAllPayments,
    // Leveling Slots
    getLevelingSlots, bookLevelingSlot, createLevelingSlot,
    // Leveling Sessions
    getLevelingSessions, createLevelingSession,
    // Admin Settings
    getAdminSettings, updateAdminSettings,
    // Subscriptions
    getSubscription, createSubscription, updateSubscription
  };
})();
