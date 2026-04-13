import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  userProfile: any | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  firebaseUser: null,
  userProfile: null,
  loading: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setLoading(false);
      }
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubProfile = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          // Defaults for fields that may be missing on older accounts
          setUserProfile({
            role: 'user',
            tagName: null,
            roundsPlayed: 0,
            wins: 0,
            totalBirdies: 0,
            totalEagles: 0,
            bestTagNumber: null,
            currentTagNumber: null,
            ...data,
          });
        } else {
          // Document missing entirely — create minimal profile from auth
          setUserProfile({
            id: firebaseUser.uid,
            email: firebaseUser.email ?? '',
            displayName: firebaseUser.displayName ?? 'Ukendt',
            initials: (firebaseUser.displayName ?? 'U').slice(0, 2).toUpperCase(),
            avatarColor: '#2D6A4F',
            role: 'user',
            currentTagNumber: null,
            roundsPlayed: 0,
            wins: 0,
            totalBirdies: 0,
            totalEagles: 0,
            bestTagNumber: null,
            tagName: null,
          });
        }
        setLoading(false);
      },
      (error) => {
        console.error('Firestore profile error:', error.code, error.message);
        setLoading(false);
      }
    );
    return unsubProfile;
  }, [firebaseUser]);

  return (
    <AuthContext.Provider value={{ firebaseUser, userProfile, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}