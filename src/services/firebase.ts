import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// 🔧 REPLACE THESE VALUES with your Firebase project config
// Go to: Firebase Console → Project Settings → Your Apps → Web App → SDK setup
const firebaseConfig = {
  apiKey: "AIzaSyDmGEevYh-iUamd1ALn-5H4SfMk4gH9M7o",
  authDomain: "tagit-app-ae11a.firebaseapp.com",
  projectId: "tagit-app-ae11a",
  storageBucket: "tagit-app-ae11a.firebasestorage.app",
  messagingSenderId: "708125792772",
  appId: "1:708125792772:web:1ea96dc03840da7360b351",
  measurementId: "G-PTNFXNK3RM"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
