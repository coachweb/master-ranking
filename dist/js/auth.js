/* js/auth.js – Firebase Authentication helpers */

const Auth = (() => {

  /**
   * Create a new user with email/password and store profile in Firestore.
   * @param {string} email
   * @param {string} password
   * @param {Object} userData  – { name, phone, cpf, playerClass }
   */
  async function signUp(email, password, userData) {
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    const uid  = cred.user.uid;

    await db.collection('users').doc(uid).set({
      uid,
      email,
      name:        userData.name        || '',
      phone:       userData.phone       || '',
      cpf:         userData.cpf         || '',
      playerClass: userData.playerClass || 'D',
      role:        'player',
      active:      true,
      createdAt:   firebase.firestore.FieldValue.serverTimestamp()
    });

    return cred.user;
  }

  /**
   * Sign in with email and password.
   */
  async function signIn(email, password) {
    const cred = await auth.signInWithEmailAndPassword(email, password);
    return cred.user;
  }

  /**
   * Sign out the current user.
   */
  async function signOut() {
    await auth.signOut();
  }

  /**
   * Subscribe to auth state changes.
   * @param {Function} callback – receives Firebase User or null
   */
  function onAuthChange(callback) {
    return auth.onAuthStateChanged(callback);
  }

  /**
   * Return the currently signed-in Firebase User (or null).
   */
  function getCurrentUser() {
    return auth.currentUser;
  }

  /**
   * Update Firestore user document fields for the given uid.
   * @param {string} uid
   * @param {Object} data  – partial user fields to update
   */
  async function updateUserProfile(uid, data) {
    await db.collection('users').doc(uid).update({
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }

  return { signUp, signIn, signOut, onAuthChange, getCurrentUser, updateUserProfile };
})();
