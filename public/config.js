// Firebase configuration
// Replace these values with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "master-ranking.firebaseapp.com",
  projectId: "master-ranking",
  storageBucket: "master-ranking.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// API base URL for Cloud Functions
const API_BASE_URL = "https://us-central1-master-ranking.cloudfunctions.net/api";

// Use emulators in development
const USE_EMULATORS = window.location.hostname === 'localhost';
