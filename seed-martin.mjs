// TagIt — Opret Martin Beuschau profil i Firestore
// Kør med: node seed-martin.mjs

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, Timestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDmGEevYh-iUamd1ALn-5H4SfMk4gH9M7o",
  authDomain: "tagit-app-ae11a.firebaseapp.com",
  projectId: "tagit-app-ae11a",
  storageBucket: "tagit-app-ae11a.firebasestorage.app",
  messagingSenderId: "708125792772",
  appId: "1:708125792772:web:1ea96dc03840da7360b351",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const UID = 'IXCRrVp4iAatoctBNW6ufNUpMvG2';

async function main() {
  console.log('🚀 Opretter Martin Beuschau i Firestore...');

  await setDoc(doc(db, 'users', UID), {
    id: UID,
    email: 'martin@beuschau.dk',
    displayName: 'Martin Beuschau',
    initials: 'MB',
    avatarColor: '#D97706',
    role: 'admin',
    currentTagNumber: 4,
    roundsPlayed: 0,
    wins: 0,
    bestTagNumber: null,
    totalBirdies: 0,
    totalEagles: 0,
    tagName: null,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });

  console.log('✓ Firestore profil oprettet med UID:', UID);

  await setDoc(doc(db, 'bagtags', '4'), {
    number: 4,
    currentOwnerId: UID,
    currentOwnerName: 'Martin Beuschau',
    assignedAt: Timestamp.now(),
  });

  console.log('✓ Bag tag #4 tildelt');
  console.log('\n✅ Færdig! Log ind med martin@beuschau.dk');

  process.exit(0);
}

main().catch(e => {
  console.error('❌ Fejl:', e.code ?? '', e.message);
  process.exit(1);
});
