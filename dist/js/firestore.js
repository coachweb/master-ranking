// firestore.js — Firestore database operations

const Firestore = (() => {
  // ── Collections ──────────────────────────────────────────────────────────────
  const PLAYERS_COL     = "players";
  const TOURNAMENTS_COL = "tournaments";
  const RANKINGS_COL    = "rankings";
  const REGISTRATIONS_COL = "registrations";

  // ── Players ───────────────────────────────────────────────────────────────────

  /**
   * Fetch all players ordered by ranking points (descending).
   * @returns {Promise<Array>}
   */
  async function getPlayers() {
    const snap = await db.collection(PLAYERS_COL).orderBy("points", "desc").get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  /**
   * Fetch a single player by Firestore document ID.
   * @param {string} id
   * @returns {Promise<Object|null>}
   */
  async function getPlayer(id) {
    const doc = await db.collection(PLAYERS_COL).doc(id).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  }

  /**
   * Create or update a player document.
   * @param {string} id  Firestore document ID (use uid from Firebase Auth).
   * @param {Object} data
   * @returns {Promise<void>}
   */
  function savePlayer(id, data) {
    return db.collection(PLAYERS_COL).doc(id).set(data, { merge: true });
  }

  // ── Tournaments ───────────────────────────────────────────────────────────────

  /**
   * Fetch all tournaments ordered by date (most recent first).
   * @returns {Promise<Array>}
   */
  async function getTournaments() {
    const snap = await db.collection(TOURNAMENTS_COL).orderBy("date", "desc").get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  /**
   * Fetch a single tournament.
   * @param {string} id
   * @returns {Promise<Object|null>}
   */
  async function getTournament(id) {
    const doc = await db.collection(TOURNAMENTS_COL).doc(id).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  }

  /**
   * Create a new tournament.
   * @param {Object} data
   * @returns {Promise<firebase.firestore.DocumentReference>}
   */
  function createTournament(data) {
    return db.collection(TOURNAMENTS_COL).add({
      ...data,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  // ── Rankings ──────────────────────────────────────────────────────────────────

  /**
   * Fetch the current master ranking (all categories).
   * @returns {Promise<Array>}
   */
  async function getRankings() {
    const snap = await db.collection(RANKINGS_COL).orderBy("position", "asc").get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  /**
   * Update a player's ranking entry after a tournament result.
   * @param {string} playerId
   * @param {Object} updates  e.g. { points, position, wins, losses }
   * @returns {Promise<void>}
   */
  function updateRanking(playerId, updates) {
    return db.collection(RANKINGS_COL).doc(playerId).set(updates, { merge: true });
  }

  // ── Registrations ─────────────────────────────────────────────────────────────

  /**
   * Register a player for a tournament.
   * @param {string} tournamentId
   * @param {string} playerId
   * @param {Object} extra  Additional registration data (e.g. category, partner).
   * @returns {Promise<firebase.firestore.DocumentReference>}
   */
  function registerForTournament(tournamentId, playerId, extra = {}) {
    return db.collection(REGISTRATIONS_COL).add({
      tournamentId,
      playerId,
      status: "pending_payment",
      registeredAt: firebase.firestore.FieldValue.serverTimestamp(),
      ...extra
    });
  }

  /**
   * Fetch all registrations for a given tournament.
   * @param {string} tournamentId
   * @returns {Promise<Array>}
   */
  async function getTournamentRegistrations(tournamentId) {
    const snap = await db.collection(REGISTRATIONS_COL)
      .where("tournamentId", "==", tournamentId)
      .get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }

  /**
   * Update the status of a registration (e.g. after payment confirmation).
   * @param {string} registrationId
   * @param {string} status  "confirmed" | "cancelled" | "pending_payment"
   * @returns {Promise<void>}
   */
  function updateRegistrationStatus(registrationId, status) {
    return db.collection(REGISTRATIONS_COL).doc(registrationId).update({ status });
  }

  return {
    getPlayers,
    getPlayer,
    savePlayer,
    getTournaments,
    getTournament,
    createTournament,
    getRankings,
    updateRanking,
    registerForTournament,
    getTournamentRegistrations,
    updateRegistrationStatus
  };
})();
