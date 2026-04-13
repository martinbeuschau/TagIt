# TagIt — Disc Golf Bag Tag Tracker

React Native app (Expo) + Firebase backend til disc golf bag tag management.

---

## Tech Stack

- **React Native** med Expo (iOS + Android)
- **Firebase** — Auth, Firestore database
- **TypeScript** — fuldt typet
- **React Navigation** — native stack + bottom tabs

---

## Kom i gang

### 1. Firebase projekt

1. Gå til [console.firebase.google.com](https://console.firebase.google.com)
2. Opret nyt projekt: `tagit-app`
3. Aktivér **Authentication → Email/Password**
4. Aktivér **Firestore Database** (start i test mode, skift til production rules senere)
5. Gå til **Projekt indstillinger → Dine apps → Tilføj app → Web**
6. Kopier din firebase config

### 2. Indsæt Firebase config

Åbn `src/services/firebase.ts` og erstat placeholder-værdierne:

```ts
const firebaseConfig = {
  apiKey: 'din-api-key',
  authDomain: 'dit-projekt.firebaseapp.com',
  projectId: 'dit-projekt-id',
  storageBucket: 'dit-projekt.appspot.com',
  messagingSenderId: '123456789',
  appId: '1:123:web:abc123',
};
```

### 3. Installer og kør

```bash
npm install
npx expo start
```

Scan QR-koden med **Expo Go** appen (iOS/Android) for at teste på din telefon.

### 4. Deploy Firestore regler

```bash
npm install -g firebase-tools
firebase login
firebase init firestore
firebase deploy --only firestore:rules,firestore:indexes
```

---

## Projekt struktur

```
tagit/
├── src/
│   ├── screens/
│   │   ├── LoginScreen.tsx          # Login
│   │   ├── RegisterScreen.tsx       # Opret konto
│   │   ├── ForgotPasswordScreen.tsx # Nulstil kodeord
│   │   ├── LeaderboardScreen.tsx    # Bag tag oversigt (#1, #2, ...)
│   │   ├── RoundsScreen.tsx         # Rundehistorik
│   │   ├── NewRoundScreen.tsx       # Registrer ny runde (singles + hold)
│   │   ├── StatsScreen.tsx          # Statistik og leaderboards
│   │   └── ProfileScreen.tsx        # Brugerprofil + tildel tag
│   ├── services/
│   │   ├── firebase.ts              # Firebase initialisering
│   │   ├── authService.ts           # Login, register, reset password
│   │   └── tagService.ts            # Bag tag algoritme + Firestore writes
│   ├── navigation/
│   │   └── AppNavigator.tsx         # Stack + Tab navigation
│   ├── hooks/
│   │   └── useAuth.tsx              # Auth context med real-time profil
│   ├── types/
│   │   └── index.ts                 # TypeScript interfaces
│   └── theme/
│       └── index.ts                 # Farver, typografi, spacing
├── App.tsx                          # Entry point
├── app.json                         # Expo konfiguration
├── firestore.rules                  # Database sikkerhedsregler
└── firestore.indexes.json           # Database indexes
```

---

## Bag Tag Algoritme

### Singles
```
1. Sorter spillere efter placering (1 = vinder)
2. Sorter alle tags i spil (lavest til højest)
3. Tildel: vinder får laveste tag, sidst placerede får højeste
```

**Eksempel:**
- Martin (#1), Lars (#5), Thomas (#7), Rasmus (#10) spiller
- Resultat: Thomas 1., Rasmus 2., Martin 3., Lars 4.
- Tags til fordeling: [#1, #5, #7, #10]
- Thomas → #1, Rasmus → #5, Martin → #7, Lars → #10

### Hold
```
1. Sorter hold efter placering
2. Vindende hold får de laveste tags
3. Internt på holdet: lavest nuværende tag beholder lavest nyt tag
```

---

## Firestore Datamodel

### `users/{uid}`
```json
{
  "id": "uid",
  "email": "thomas@example.com",
  "displayName": "Thomas Holm",
  "initials": "TH",
  "avatarColor": "#2D6A4F",
  "currentTagNumber": 1,
  "roundsPlayed": 14,
  "wins": 5,
  "bestTagNumber": 1,
  "totalBirdies": 42,
  "totalEagles": 3
}
```

### `bagtags/{number}`
```json
{
  "number": 1,
  "currentOwnerId": "uid",
  "currentOwnerName": "Thomas Holm",
  "assignedAt": "timestamp"
}
```

### `rounds/{roundId}`
```json
{
  "format": "singles",
  "courseName": "Krogerup Disc Golf",
  "date": "timestamp",
  "results": [
    {
      "userId": "uid",
      "userName": "Thomas Holm",
      "position": 1,
      "previousTagNumber": 7,
      "newTagNumber": 1,
      "birdies": 3
    }
  ]
}
```

---

## Features roadmap

### v1.0 (dette release)
- [x] Brugeroprettelse og login
- [x] Nulstil adgangskode via e-mail
- [x] Bag tag leaderboard (real-time)
- [x] Registrer runde — singles format
- [x] Registrer runde — hold format (2-3 per hold)
- [x] Bag tag algoritme (singles + hold)
- [x] Rundehistorik
- [x] Grundlæggende statistik
- [x] Brugerprofil

### v1.1 (næste sprint)
- [ ] Score input per hul (birdies, eagles, bogeys)
- [ ] Kursus-administration (tilføj egne baner)
- [ ] Push notifikationer (du har fået udfordret dit tag)
- [ ] Statistik: længst tid med #1, H2H, tag ratio

### v1.2
- [ ] GPS tracking af runden (kort over banen)
- [ ] Skridt-tæller integration (HealthKit / Google Fit)
- [ ] Hold-statistik dybdegående
- [ ] Sociale features (kommentarer på runder)
