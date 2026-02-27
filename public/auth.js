// Authentication module

let auth;

function initAuth() {
  auth = firebase.auth();
  if (USE_EMULATORS) {
    auth.useEmulator('http://localhost:9099');
  }
}

/**
 * Sign up a new user with email and password.
 */
async function signUp({ email, password, name, phone, cpf, playerClass }) {
  if (!isValidEmail(email)) throw new Error('Email inválido.');
  if (password.length < 6) throw new Error('Senha deve ter pelo menos 6 caracteres.');
  if (!name || name.trim().length < 2) throw new Error('Nome inválido.');
  if (!playerClass) throw new Error('Selecione uma classe.');

  const cred = await auth.createUserWithEmailAndPassword(email, password);
  const uid = cred.user.uid;

  await cred.user.updateProfile({ displayName: name.trim() });

  // Create user document in Firestore
  await createUserDocument(uid, {
    uid,
    email,
    name: name.trim(),
    phone: phone || '',
    cpf: cpf || '',
    class: playerClass,
    role: 'user',
    subscriptionActive: false,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  return cred.user;
}

/**
 * Sign in with email and password.
 */
async function signIn(email, password) {
  if (!isValidEmail(email)) throw new Error('Email inválido.');
  if (!password) throw new Error('Senha obrigatória.');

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
 * Send password reset email.
 */
async function resetPassword(email) {
  if (!isValidEmail(email)) throw new Error('Email inválido.');
  await auth.sendPasswordResetEmail(email);
}

/**
 * Get the current user.
 */
function getCurrentUser() {
  return auth ? auth.currentUser : null;
}

/**
 * Get the ID token for the current user.
 */
async function getIdToken() {
  const user = getCurrentUser();
  if (!user) throw new Error('Usuário não autenticado.');
  return user.getIdToken();
}

/**
 * Listen for auth state changes.
 */
function onAuthStateChanged(callback) {
  if (!auth) return;
  return auth.onAuthStateChanged(callback);
}
