// Firebase Configuration — Firestore only (no Auth required)
// Replace these values with your actual Firebase project config
const firebaseConfig = {
  apiKey: "AIzaSyC7rrcUotF9t5AQp34n6IKnpeS3WXaXyzM",
  authDomain: "svsawmill-63051.firebaseapp.com",
  projectId: "svsawmill-63051",
  storageBucket: "svsawmill-63051.firebasestorage.app",
  messagingSenderId: "495425060192",
  appId: "1:495425060192:web:ac6f33b6a8982e51903205"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Firestore DB only — no Auth
const db = firebase.firestore();

// Collections
const COLLECTIONS = {
  CREDIT: 'credit_amounts',
  SPENDING: 'spending_amounts',
  INCOME_WOOD: 'income_wood',
  OUTGOING_WOOD: 'outgoing_wood',
  LABOUR: 'labour_charges',
  VAN: 'van_expenses'
};
