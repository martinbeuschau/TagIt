// TagIt — Firebase Seed Script
// Kør med: node seed.js

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, writeBatch, Timestamp } from 'firebase/firestore';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';

// 🔧 INDSÆT DIN FIREBASE CONFIG HER
const firebaseConfig = {
 apiKey: "AIzaSyDmGEevYh-iUamd1ALn-5H4SfMk4gH9M7o",
   authDomain: "tagit-app-ae11a.firebaseapp.com",
   projectId: "tagit-app-ae11a",
   storageBucket: "tagit-app-ae11a.firebasestorage.app",
   messagingSenderId: "708125792772",
   appId: "1:708125792772:web:1ea96dc03840da7360b351",
   measurementId: "G-PTNFXNK3RM",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const PLAYERS = [
  { name: 'Thomas Holm',     email: 'thomas@tagit.dk',  password: 'tagit123', initials: 'TH', color: '#2D6A4F', tag: 1,  wins: 8,  rounds: 22, birdies: 67, eagles: 4 },
  { name: 'Rasmus Kirk',     email: 'rasmus@tagit.dk',  password: 'tagit123', initials: 'RK', color: '#1D9E75', tag: 2,  wins: 6,  rounds: 18, birdies: 51, eagles: 2 },
  { name: 'Mette Dahl',      email: 'mette@tagit.dk',   password: 'tagit123', initials: 'MD', color: '#DB2777', tag: 3,  wins: 5,  rounds: 15, birdies: 44, eagles: 1 },
  { name: 'Martin Lund',     email: 'martin@tagit.dk',  password: 'tagit123', initials: 'ML', color: '#D97706', tag: 4,  wins: 9,  rounds: 26, birdies: 84, eagles: 6 },
  { name: 'Lars Brandt',     email: 'lars@tagit.dk',    password: 'tagit123', initials: 'LB', color: '#3B82F6', tag: 5,  wins: 3,  rounds: 11, birdies: 29, eagles: 0 },
  { name: 'Sara Nørgaard',   email: 'sara@tagit.dk',    password: 'tagit123', initials: 'SN', color: '#7C3AED', tag: 6,  wins: 4,  rounds: 13, birdies: 38, eagles: 2 },
  { name: 'Jakob Poulsen',   email: 'jakob@tagit.dk',   password: 'tagit123', initials: 'JP', color: '#EF4444', tag: 7,  wins: 2,  rounds: 9,  birdies: 21, eagles: 0 },
  { name: 'Niels Harder',    email: 'niels@tagit.dk',   password: 'tagit123', initials: 'NH', color: '#0891B2', tag: 8,  wins: 1,  rounds: 7,  birdies: 14, eagles: 1 },
  { name: 'Anna Vestergaard',email: 'anna@tagit.dk',    password: 'tagit123', initials: 'AV', color: '#65A30D', tag: 9,  wins: 2,  rounds: 8,  birdies: 17, eagles: 0 },
  { name: 'Peter Skov',      email: 'peter@tagit.dk',   password: 'tagit123', initials: 'PS', color: '#C2410C', tag: 10, wins: 1,  rounds: 6,  birdies: 11, eagles: 0 },
];

const COURSES = ['Krogerup Disc Golf','Fælledparken DGC','Silkeborg DGC','Vejle DGC','Randers DGK'];

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return Timestamp.fromDate(d);
}

const ROUNDS = [
  { id: 'round_001', course: COURSES[0], daysAgo: 1, format: 'singles',
    results: [
      { playerIndex: 0, position: 1, prevTag: 3, newTag: 1, birdies: 5, score: -3 },
      { playerIndex: 1, position: 2, prevTag: 7, newTag: 2, birdies: 3, score: -1 },
      { playerIndex: 2, position: 3, prevTag: 1, newTag: 3, birdies: 2, score: 0 },
      { playerIndex: 3, position: 4, prevTag: 2, newTag: 7, birdies: 1, score: 1 },
    ]},
  { id: 'round_002', course: COURSES[1], daysAgo: 4, format: 'singles',
    results: [
      { playerIndex: 3, position: 1, prevTag: 4, newTag: 1, birdies: 6, score: -4 },
      { playerIndex: 0, position: 2, prevTag: 1, newTag: 4, birdies: 4, score: -2 },
      { playerIndex: 4, position: 3, prevTag: 5, newTag: 5, birdies: 2, score: 0 },
      { playerIndex: 5, position: 4, prevTag: 6, newTag: 6, birdies: 1, score: 2 },
    ]},
  { id: 'round_003', course: COURSES[2], daysAgo: 7, format: 'teams',
    teamResults: [
      { teamName: 'Thomas & Lars', position: 1, members: [{ playerIndex: 0, prevTag: 1, newTag: 1 },{ playerIndex: 4, prevTag: 9, newTag: 5 }]},
      { teamName: 'Martin & Sara', position: 2, members: [{ playerIndex: 3, prevTag: 5, newTag: 9 },{ playerIndex: 5, prevTag: 6, newTag: 6 }]},
    ]},
  { id: 'round_004', course: COURSES[3], daysAgo: 11, format: 'singles',
    results: [
      { playerIndex: 2, position: 1, prevTag: 8, newTag: 2, birdies: 4, score: -2 },
      { playerIndex: 6, position: 2, prevTag: 2, newTag: 8, birdies: 2, score: 1 },
      { playerIndex: 7, position: 3, prevTag: 3, newTag: 3, birdies: 1, score: 2 },
      { playerIndex: 8, position: 4, prevTag: 9, newTag: 9, birdies: 0, score: 3 },
    ]},
  { id: 'round_005', course: COURSES[0], daysAgo: 14, format: 'singles',
    results: [
      { playerIndex: 1, position: 1, prevTag: 5, newTag: 1, birdies: 7, score: -5 },
      { playerIndex: 9, position: 2, prevTag: 10, newTag: 5, birdies: 3, score: -1 },
      { playerIndex: 0, position: 3, prevTag: 1, newTag: 10, birdies: 2, score: 0 },
      { playerIndex: 3, position: 4, prevTag: 4, newTag: 4, birdies: 1, score: 1 },
    ]},
  { id: 'round_006', course: COURSES[4], daysAgo: 18, format: 'teams',
    teamResults: [
      { teamName: 'Rasmus & Mette', position: 1, members: [{ playerIndex: 1, prevTag: 2, newTag: 2 },{ playerIndex: 2, prevTag: 3, newTag: 3 }]},
      { teamName: 'Jakob & Niels',  position: 2, members: [{ playerIndex: 6, prevTag: 7, newTag: 7 },{ playerIndex: 7, prevTag: 8, newTag: 8 }]},
    ]},
  { id: 'round_007', course: COURSES[1], daysAgo: 21, format: 'singles',
    results: [
      { playerIndex: 3, position: 1, prevTag: 2, newTag: 1, birdies: 5, score: -3 },
      { playerIndex: 5, position: 2, prevTag: 6, newTag: 2, birdies: 3, score: 0 },
      { playerIndex: 2, position: 3, prevTag: 1, newTag: 6, birdies: 1, score: 1 },
      { playerIndex: 8, position: 4, prevTag: 9, newTag: 9, birdies: 0, score: 3 },
    ]},
];

async function createAuthUsers() {
  console.log('\n📧 Opretter Firebase Auth brugere...');
  const uids = {};
  for (const player of PLAYERS) {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, player.email, player.password);
      uids[player.name] = user.uid;
      console.log(`  ✓ ${player.name}`);
    } catch (e) {
      if (e.code === 'auth/email-already-in-use') {
        try {
          const { user } = await signInWithEmailAndPassword(auth, player.email, player.password);
          uids[player.name] = user.uid;
          console.log(`  ↺ ${player.name} (eksisterer allerede)`);
        } catch (e2) { console.error(`  ✗ ${player.name}: ${e2.message}`); }
      } else { console.error(`  ✗ ${player.name}: ${e.message}`); }
    }
  }
  return uids;
}

async function seedUsers(uids) {
  console.log('\n👤 Opretter brugerprofiler...');
  const batch = writeBatch(db);
  for (const player of PLAYERS) {
    const uid = uids[player.name];
    if (!uid) continue;
    batch.set(doc(db, 'users', uid), {
      id: uid, email: player.email, displayName: player.name,
      initials: player.initials, avatarColor: player.color,
      currentTagNumber: player.tag, roundsPlayed: player.rounds,
      wins: player.wins, bestTagNumber: 1,
      totalBirdies: player.birdies, totalEagles: player.eagles,
      createdAt: Timestamp.now(), updatedAt: Timestamp.now(),
    });
    console.log(`  ✓ ${player.name} → Bag Tag #${player.tag}`);
  }
  await batch.commit();
}

async function seedBagTags(uids) {
  console.log('\n🏷️  Opretter bag tags...');
  const batch = writeBatch(db);
  for (const player of PLAYERS) {
    const uid = uids[player.name];
    if (!uid) continue;
    batch.set(doc(db, 'bagtags', String(player.tag)), {
      number: player.tag, currentOwnerId: uid,
      currentOwnerName: player.name, assignedAt: Timestamp.now(),
    });
    console.log(`  ✓ #${player.tag} → ${player.name}`);
  }
  await batch.commit();
}

async function seedRounds(uids) {
  console.log('\n⛳ Opretter runder...');
  for (const round of ROUNDS) {
    const roundData = {
      id: round.id, format: round.format, courseName: round.course,
      courseId: round.course.toLowerCase().replace(/\s/g, '_'),
      date: daysAgo(round.daysAgo), createdAt: daysAgo(round.daysAgo),
    };
    if (round.format === 'singles') {
      roundData.results = round.results.map((r) => {
        const player = PLAYERS[r.playerIndex];
        return { userId: uids[player.name], userName: player.name,
          position: r.position, previousTagNumber: r.prevTag,
          newTagNumber: r.newTag, score: r.score ?? null, birdies: r.birdies ?? null };
      });
    } else {
      roundData.teamResults = round.teamResults.map((t) => ({
        teamName: t.teamName, position: t.position,
        members: t.members.map((m) => {
          const player = PLAYERS[m.playerIndex];
          return { userId: uids[player.name], userName: player.name, previousTag: m.prevTag, newTag: m.newTag };
        }),
      }));
    }
    await setDoc(doc(db, 'rounds', round.id), roundData);
    console.log(`  ✓ ${round.course} (${round.daysAgo} dage siden)`);
  }
}

async function main() {
  console.log('🚀 TagIt — Firebase Seed Script');
  console.log('================================');
  try {
    const uids = await createAuthUsers();
    if (Object.keys(uids).length === 0) {
      console.error('\n❌ Ingen brugere oprettet — tjek Firebase config og at Email/Password auth er aktiveret');
      process.exit(1);
    }
    await seedUsers(uids);
    await seedBagTags(uids);
    await seedRounds(uids);
    console.log('\n✅ Seed færdig!');
    console.log('================================');
    console.log(`👥 ${Object.keys(uids).length} spillere oprettet`);
    console.log(`🏷️  10 bag tags tildelt (#1–#10)`);
    console.log(`⛳ ${ROUNDS.length} runder oprettet`);
    console.log('\n📱 Log ind med:');
    console.log('   E-mail: thomas@tagit.dk');
    console.log('   Kode:   tagit123');
    console.log('\n(Alle test-brugere har koden: tagit123)');
    process.exit(0);
  } catch (e) {
    console.error('\n❌ Fejl:', e.message);
    console.error(e);
    process.exit(1);
  }
}

main();
