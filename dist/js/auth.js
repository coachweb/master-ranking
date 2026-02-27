// auth.js — Authentication helpers using Firebase Auth

const Auth = (() => {
  /**
   * Register a new user with e-mail and password.
   * @param {string} email
   * @param {string} password
   * @param {string} displayName
   * @returns {Promise<firebase.auth.UserCredential>}
   */
  async function register(email, password, displayName) {
    const credential = await auth.createUserWithEmailAndPassword(email, password);
    await credential.user.updateProfile({ displayName });
    return credential;
  }

  /**
   * Sign in an existing user.
   * @param {string} email
   * @param {string} password
   * @returns {Promise<firebase.auth.UserCredential>}
   */
  function login(email, password) {
    return auth.signInWithEmailAndPassword(email, password);
  }

  /**
   * Sign out the current user.
   * @returns {Promise<void>}
   */
  function logout() {
    return auth.signOut();
  }

  /**
   * Send a password-reset e-mail.
   * @param {string} email
   * @returns {Promise<void>}
   */
  function resetPassword(email) {
    return auth.sendPasswordResetEmail(email);
  }

  /**
   * Subscribe to authentication state changes.
   * @param {function} callback  Called with the Firebase User object (or null).
   */
  function onAuthStateChanged(callback) {
    return auth.onAuthStateChanged(callback);
  }

  /**
   * Return the currently signed-in user (or null).
   * @returns {firebase.User|null}
   */
  function currentUser() {
    return auth.currentUser;
  }

  return { register, login, logout, resetPassword, onAuthStateChanged, currentUser };
})();
