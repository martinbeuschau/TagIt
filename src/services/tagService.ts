import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  query,
  orderBy,
  writeBatch,
  serverTimestamp,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';

export interface RoundPlayer {
  userId: string;
  userName: string;
  currentTag: number;
  position: number; // 1 = winner
  score?: number;
  birdies?: number;
  eagles?: number;
}

export interface RoundTeam {
  teamName: string;
  members: { userId: string; userName: string; currentTag: number }[];
  position: number;
}

/**
 * Core bag tag algorithm for singles play.
 * Winners take the lowest tags in order of placement.
 */
export function calculateSinglesTagSwap(players: RoundPlayer[]): RoundPlayer[] {
  const sorted = [...players].sort((a, b) => a.position - b.position);
  const sortedTags = [...players.map((p) => p.currentTag)].sort((a, b) => a - b);
  return sorted.map((player, i) => ({ ...player, newTag: sortedTags[i] }));
}

/**
 * Core bag tag algorithm for team play.
 * Teams ranked by position. Internally, lowest tag holder on winning team keeps lowest tag.
 */
export function calculateTeamsTagSwap(teams: RoundTeam[]): RoundTeam[] {
  const sortedTeams = [...teams].sort((a, b) => a.position - b.position);
  const allTags = teams.flatMap((t) => t.members.map((m) => m.currentTag)).sort((a, b) => a - b);

  let tagIndex = 0;
  return sortedTeams.map((team) => {
    const teamTagCount = team.members.length;
    const assignedTags = allTags.slice(tagIndex, tagIndex + teamTagCount);
    tagIndex += teamTagCount;

    // Sort members by current tag (lowest keeps lowest within team)
    const sortedMembers = [...team.members].sort((a, b) => a.currentTag - b.currentTag);
    const newMembers = sortedMembers.map((member, i) => ({
      ...member,
      newTag: assignedTags[i],
    }));

    return { ...team, members: newMembers };
  });
}

export async function saveRound(
  format: 'singles' | 'teams',
  courseName: string,
  courseId: string,
  players: RoundPlayer[],
  teams?: RoundTeam[]
): Promise<string> {
  const batch = writeBatch(db);
  const roundRef = doc(collection(db, 'rounds'));
  const now = serverTimestamp();

  if (format === 'singles') {
    const results = calculateSinglesTagSwap(players);

    // Update each user's tag
    for (const result of results) {
      const userRef = doc(db, 'users', result.userId);
      const newTag = (result as any).newTag;

      batch.update(userRef, {
        currentTagNumber: newTag,
        updatedAt: now,
      });

      // Update bag tag ownership
      const tagRef = doc(db, 'bagtags', String(newTag));
      batch.set(
        tagRef,
        {
          number: newTag,
          currentOwnerId: result.userId,
          currentOwnerName: result.userName,
          assignedAt: now,
        },
        { merge: true }
      );
    }

    // Save round document
    batch.set(roundRef, {
      id: roundRef.id,
      format: 'singles',
      courseName,
      courseId,
      date: now,
      createdAt: now,
      results: results.map((r) => ({
        userId: r.userId,
        userName: r.userName,
        position: r.position,
        previousTagNumber: r.currentTag,
        newTagNumber: (r as any).newTag,
        score: r.score ?? null,
        birdies: r.birdies ?? null,
        eagles: r.eagles ?? null,
      })),
    });
  } else if (format === 'teams' && teams) {
    const updatedTeams = calculateTeamsTagSwap(teams);

    for (const team of updatedTeams) {
      for (const member of team.members) {
        const userRef = doc(db, 'users', member.userId);
        const newTag = (member as any).newTag;
        batch.update(userRef, { currentTagNumber: newTag, updatedAt: now });

        const tagRef = doc(db, 'bagtags', String(newTag));
        batch.set(
          tagRef,
          {
            number: newTag,
            currentOwnerId: member.userId,
            currentOwnerName: member.userName,
            assignedAt: now,
          },
          { merge: true }
        );
      }
    }

    batch.set(roundRef, {
      id: roundRef.id,
      format: 'teams',
      courseName,
      courseId,
      date: now,
      createdAt: now,
      teamResults: updatedTeams.map((t) => ({
        teamName: t.teamName,
        position: t.position,
        members: t.members.map((m) => ({
          userId: m.userId,
          userName: m.userName,
          previousTag: m.currentTag,
          newTag: (m as any).newTag,
        })),
      })),
    });
  }

  await batch.commit();
  return roundRef.id;
}

export async function getAllBagTags() {
  const q = query(collection(db, 'bagtags'), orderBy('number'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}

export async function getAllUsers() {
  const q = query(collection(db, 'users'), orderBy('currentTagNumber'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}

export async function getRecentRounds(limit = 20) {
  const q = query(collection(db, 'rounds'), orderBy('date', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.slice(0, limit).map((d) => d.data());
}

export async function assignInitialTag(userId: string, userName: string, tagNumber: number) {
  const batch = writeBatch(db);
  const userRef = doc(db, 'users', userId);
  const tagRef = doc(db, 'bagtags', String(tagNumber));

  batch.update(userRef, { currentTagNumber: tagNumber, updatedAt: serverTimestamp() });
  batch.set(tagRef, {
    number: tagNumber,
    currentOwnerId: userId,
    currentOwnerName: userName,
    assignedAt: serverTimestamp(),
  });

  await batch.commit();
}
