export interface User {
  id: string;
  email: string;
  displayName: string;
  initials: string;
  avatarColor: string;
  currentTagNumber: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BagTag {
  id: string;
  number: number;
  currentOwnerId: string;
  currentOwnerName: string;
  previousOwnerId?: string;
  assignedAt: Date;
  history: TagHistoryEntry[];
}

export interface TagHistoryEntry {
  ownerId: string;
  ownerName: string;
  from: Date;
  to: Date | null;
  roundId?: string;
}

export interface Round {
  id: string;
  courseId: string;
  courseName: string;
  date: Date;
  format: 'singles' | 'teams';
  createdBy: string;
  results: RoundResult[];
  teamResults?: TeamResult[];
  createdAt: Date;
}

export interface RoundResult {
  userId: string;
  userName: string;
  position: number;
  previousTagNumber: number;
  newTagNumber: number;
  score?: number;
  birdies?: number;
  eagles?: number;
  pars?: number;
  bogeys?: number;
  teamId?: string;
}

export interface TeamResult {
  teamId: string;
  teamName: string;
  memberIds: string[];
  memberNames: string[];
  position: number;
  previousTags: number[];
  newTags: number[];
}

export interface Course {
  id: string;
  name: string;
  city: string;
  holes: number;
  par: number;
}

export interface PlayerStats {
  userId: string;
  userName: string;
  roundsPlayed: number;
  wins: number;
  bestTagNumber: number;
  daysWithTagOne: number;
  currentStreak: number;
  bestScore: number | null;
  totalBirdies: number;
  totalEagles: number;
  averageScore: number | null;
  tagHistory: { tag: number; count: number }[];
  winRate: number;
}

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  Main: undefined;
};

export type MainTabParamList = {
  Leaderboard: undefined;
  Rounds: undefined;
  NewRound: undefined;
  Stats: undefined;
  Profile: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};
