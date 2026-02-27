# Master Ranking – Pickleball Tournament System

A fully standalone web application for managing pickleball tournaments. No backend required — runs entirely on Firebase (Auth + Firestore) and uploads directly to Locaweb static hosting.

---

## 📁 Project Structure

```
dist/                          ← Upload this folder to Locaweb
├── index.html                 ← Single-page application shell
├── css/
│   └── styles.css             ← All responsive styles (green/gold theme)
├── js/
│   ├── config.js              ← Firebase project configuration ⚠️ edit this
│   ├── auth.js                ← Firebase Authentication helpers
│   ├── firestore.js           ← Firestore CRUD for all 11 collections
│   ├── payments.js            ← PagSeguro redirect + payment tracking
│   ├── guards.js              ← Route protection (auth, admin, subscription)
│   ├── ui.js                  ← Shared UI utilities (alerts, modals, spinner)
│   └── app.js                 ← SPA router + all 15 page renderers
└── assets/                    ← Static images / logos (add your own)

firebase.json                  ← Reference only (not deployed to Firebase Hosting)
seed.js                        ← One-time DB initializer (run locally, see below)
```

---

## 🚀 Deployment to Locaweb – Step by Step

### 1. Set Up Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Enable **Authentication → Email/Password** provider.
3. Enable **Firestore Database** (start in **production mode**).
4. In **Project Settings → General**, scroll to "Your apps", click **Web** (`</>`), register the app, and copy the config snippet.

### 2. Configure the App

Open `dist/js/config.js` and replace the placeholder values with your real Firebase credentials:

```js
const firebaseConfig = {
  apiKey:            "AIza...",
  authDomain:        "my-project.firebaseapp.com",
  projectId:         "my-project",
  storageBucket:     "my-project.appspot.com",
  messagingSenderId: "1234567890",
  appId:             "1:1234567890:web:abc123"
};
```

Open `dist/js/payments.js` and set your PagSeguro seller e-mail:

```js
const PAGSEGURO_EMAIL = 'minhaconta@pagseguro.com.br';
```

### 3. Apply Firestore Security Rules

In the Firebase Console → Firestore → **Rules** tab, paste the following:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Users can read/write their own profile
    match /users/{uid} {
      allow read, update: if request.auth.uid == uid;
      allow create: if request.auth != null;
      allow read, write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    // Subscriptions — own data only
    match /subscriptions/{uid} {
      allow read: if request.auth.uid == uid;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    // Seasons & standings — public read, admin write
    match /seasons/{doc} {
      allow read: if true;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    match /standings/{doc} {
      allow read: if true;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    // Enrollments — own read/create; admin full
    match /enrollments/{doc} {
      allow read, create: if request.auth != null;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    // Matches — participants read/write; admin full
    match /matches/{doc} {
      allow read, write: if request.auth != null;
    }

    // Results — authenticated write; admin full
    match /results/{doc} {
      allow read, write: if request.auth != null;
    }

    // Payments — own read; admin write
    match /payments/{doc} {
      allow create: if request.auth != null;
      allow read: if request.auth.uid == resource.data.userId;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    // Leveling slots — authenticated read/write
    match /levelingSlots/{doc} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
    match /levelingSessions/{doc} {
      allow read, write: if request.auth != null;
    }

    // Admin settings — public read, admin write
    match /adminSettings/{doc} {
      allow read: if true;
      allow write: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

### 4. Seed the Database (first time only)

```bash
npm install firebase-admin
# Download your service account key from Firebase Console → Project Settings → Service accounts
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json node seed.js
```

Edit `seed.js` first to replace `YOUR_PROJECT_ID` and `REPLACE_WITH_ADMIN_UID` with real values.

### 5. Upload to Locaweb

Using Locaweb's File Manager or FTP client:

```
Upload the contents of dist/ to:
/public_html/master-ranking/
```

Your app will be available at:
```
https://www.pickleball.com.br/master-ranking/
```

> **Tip:** If your domain root should be the app, upload `dist/` contents directly to `/public_html/`.

---

## 📄 Pages Included

| Route | Page | Auth Required |
|-------|------|---------------|
| `#home` | Landing page | No |
| `#login` | Sign in | No |
| `#signup` | Create account | No |
| `#standings` | Rankings by class | No |
| `#regulations` | Tournament rules | No |
| `#dashboard` | User overview | ✅ |
| `#profile` | Edit profile | ✅ |
| `#subscription` | Plans + PagSeguro payment | ✅ |
| `#leveling-request` | Request evaluation | ✅ + Subscription |
| `#leveling-slots` | Book leveling slot | ✅ |
| `#enrollment` | Season enrollment | ✅ + Subscription |
| `#schedule` | Schedule a match | ✅ + Subscription |
| `#my-matches` | View & confirm matches | ✅ |
| `#submit-result` | Enter match score | ✅ |
| `#admin` | Admin panel | ✅ + Admin role |

---

## 💳 Payments (PagSeguro)

Payments use a simple redirect flow — no webhook required:

1. User clicks "Subscribe" → app creates a `payments/{id}` document (status: `pending`)
2. User is redirected to PagSeguro checkout page
3. After payment, PagSeguro redirects back to your site
4. Admin manually verifies payment in the Admin panel and sets status to `active`

Optional: configure a PagSeguro webhook to auto-verify payments (advanced).

---

## 🛠️ Local Testing

Open `dist/index.html` in your browser. Because it uses ES modules loaded over `file://`, some browsers may block Firestore requests.

For best results, serve locally:

```bash
# Python 3
python3 -m http.server 8080 --directory dist

# Then open: http://localhost:8080
```

---

## 📦 No Build Process

- No npm build required
- No bundling or transpilation
- Files are used **as-is**
- Just configure `config.js` and upload `dist/`
