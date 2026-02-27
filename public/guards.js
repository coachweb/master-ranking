// Route guards for page access control

/**
 * Redirect to login if user is not authenticated.
 */
async function requireAuth() {
  return new Promise(resolve => {
    const unsubscribe = onAuthStateChanged(async user => {
      unsubscribe();
      if (!user) {
        navigate('/login');
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
}

/**
 * Redirect to subscription page if user has no active subscription.
 */
async function requireSubscription() {
  const ok = await requireAuth();
  if (!ok) return false;

  const user = getCurrentUser();
  const profile = await getUserDocument(user.uid);
  if (!profile || !profile.subscriptionActive) {
    navigate('/subscription');
    return false;
  }
  return true;
}

/**
 * Redirect to home if user is not an admin.
 */
async function requireAdmin() {
  const ok = await requireAuth();
  if (!ok) return false;

  const user = getCurrentUser();
  const profile = await getUserDocument(user.uid);
  if (!profile || profile.role !== 'admin') {
    navigate('/');
    return false;
  }
  return true;
}

/**
 * Redirect to home if user is not an evaluator or admin.
 */
async function requireEvaluator() {
  const ok = await requireAuth();
  if (!ok) return false;

  const user = getCurrentUser();
  const profile = await getUserDocument(user.uid);
  if (!profile || !['admin', 'evaluator'].includes(profile.role)) {
    navigate('/');
    return false;
  }
  return true;
}

/**
 * Redirect to dashboard if user is already authenticated (for login/signup pages).
 */
async function redirectIfAuthenticated() {
  return new Promise(resolve => {
    const unsubscribe = onAuthStateChanged(user => {
      unsubscribe();
      if (user) {
        navigate('/dashboard');
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
}
