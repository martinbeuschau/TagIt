import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import { collection, query, orderBy, getDocs, limit } from 'firebase/firestore';
import { db } from '../services/firebase';
import { colors, typography, spacing, radius, shadows } from '../theme';

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {sub && <Text style={styles.statSub}>{sub}</Text>}
    </View>
  );
}

function LeaderRow({ rank, name, value, initials, color }: any) {
  return (
    <View style={styles.leaderRow}>
      <Text style={styles.leaderRank}>{rank}</Text>
      <View style={[styles.leaderAvatar, { backgroundColor: color || colors.primary }]}>
        <Text style={styles.leaderInitials}>{initials}</Text>
      </View>
      <Text style={styles.leaderName}>{name}</Text>
      <Text style={styles.leaderValue}>{value}</Text>
    </View>
  );
}

export default function StatsScreen() {
  const [users, setUsers] = useState<any[]>([]);
  const [rounds, setRounds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'individuel' | 'hold'>('individuel');

  useEffect(() => {
    async function load() {
      const [usersSnap, roundsSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), orderBy('roundsPlayed', 'desc'))),
        getDocs(query(collection(db, 'rounds'), orderBy('date', 'desc'), limit(100))),
      ]);
      setUsers(usersSnap.docs.map((d) => d.data()));
      setRounds(roundsSnap.docs.map((d) => d.data()));
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;

  const totalRounds = rounds.length;
  const activePlayers = users.filter((u) => u.currentTagNumber != null).length;
  const allBirdies = users.reduce((sum, u) => sum + (u.totalBirdies ?? 0), 0);

  // Derived stats
  const mostRounds = [...users].sort((a, b) => (b.roundsPlayed ?? 0) - (a.roundsPlayed ?? 0)).slice(0, 5);
  const mostBirdies = [...users].sort((a, b) => (b.totalBirdies ?? 0) - (a.totalBirdies ?? 0)).slice(0, 5);
  const mostWins = [...users].sort((a, b) => (b.wins ?? 0) - (a.wins ?? 0)).slice(0, 5);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Statistik</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {/* Summary cards */}
        <View style={styles.statGrid}>
          <StatCard label="Runder spillet" value={totalRounds} sub="total" />
          <StatCard label="Aktive spillere" value={activePlayers} sub="med bag tag" />
          <StatCard label="Birdies samlet" value={allBirdies} sub="på tværs af alle" />
          <StatCard label="Gennemsnit/runde" value={totalRounds > 0 ? (allBirdies / totalRounds).toFixed(1) : '–'} sub="birdies" />
        </View>

        {/* Tab bar */}
        <View style={styles.tabBar}>
          {(['individuel', 'hold'] as const).map((tab) => (
            <TouchableOpacity key={tab} style={[styles.tab, activeTab === tab && styles.tabActive]} onPress={() => setActiveTab(tab)}>
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab === 'individuel' ? 'Individuel' : 'Hold'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'individuel' && (
          <>
            {/* Longest tag #1 - placeholder since we'd need history tracking */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Flest runder spillet</Text>
              <View style={styles.leaderboard}>
                {mostRounds.map((u, i) => (
                  <LeaderRow key={u.id} rank={i + 1} name={u.displayName} value={`${u.roundsPlayed ?? 0} runder`} initials={u.initials} color={u.avatarColor} />
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Flest sejre</Text>
              <View style={styles.leaderboard}>
                {mostWins.map((u, i) => (
                  <LeaderRow key={u.id} rank={i + 1} name={u.displayName} value={`${u.wins ?? 0} sejre`} initials={u.initials} color={u.avatarColor} />
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Flest birdies</Text>
              <View style={styles.leaderboard}>
                {mostBirdies.map((u, i) => (
                  <LeaderRow key={u.id} rank={i + 1} name={u.displayName} value={`${u.totalBirdies ?? 0} birdies`} initials={u.initials} color={u.avatarColor} />
                ))}
              </View>
            </View>

            <View style={styles.comingSoon}>
              <Text style={styles.comingSoonTitle}>Kommer snart</Text>
              {[
                'Længst tid med Bag Tag #1',
                'Bedste gennemsnitsscore pr. bane',
                'Head-to-head statistik',
                'Tag vundet/tabt ratio',
                'Mest dramatiske tag-stigning',
                'Aktiv stræk (runder i træk)',
              ].map((item) => (
                <View key={item} style={styles.comingSoonItem}>
                  <Text style={styles.comingSoonText}>· {item}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {activeTab === 'hold' && (
          <View style={styles.comingSoon}>
            <Text style={styles.comingSoonTitle}>Hold statistik</Text>
            <Text style={styles.comingSoonSub}>Optjenes når hold-runder registreres</Text>
            {[
              'Bedste hold win rate',
              'Bedste holdpartner-kombination',
              'Hold birdies samlet',
              'Hold gennemsnitsscore',
            ].map((item) => (
              <View key={item} style={styles.comingSoonItem}>
                <Text style={styles.comingSoonText}>· {item}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: colors.primary, paddingTop: 56, paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
  headerTitle: { fontSize: typography.sizes.xxxl, fontWeight: '800', color: colors.white },
  body: { padding: spacing.lg, paddingBottom: 80 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  statCard: { flex: 1, minWidth: '45%', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, ...shadows.sm },
  statLabel: { fontSize: typography.sizes.xs, color: colors.gray400, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: '800', color: colors.primary },
  statSub: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 2 },
  tabBar: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, padding: 4, marginBottom: spacing.lg, ...shadows.sm },
  tab: { flex: 1, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: colors.primary },
  tabText: { fontSize: typography.sizes.sm, fontWeight: '600', color: colors.gray500 },
  tabTextActive: { color: colors.white },
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: colors.gray500, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: spacing.sm },
  leaderboard: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadows.sm },
  leaderRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 0.5, borderBottomColor: colors.border, gap: spacing.md },
  leaderRank: { fontSize: typography.sizes.md, fontWeight: '700', color: colors.gray400, width: 20 },
  leaderAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  leaderInitials: { color: colors.white, fontSize: 12, fontWeight: '700' },
  leaderName: { flex: 1, fontSize: typography.sizes.md, fontWeight: '500', color: colors.black },
  leaderValue: { fontSize: typography.sizes.sm, color: colors.gray500, fontWeight: '600' },
  comingSoon: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl, ...shadows.sm },
  comingSoonTitle: { fontSize: typography.sizes.lg, fontWeight: '700', color: colors.primary, marginBottom: spacing.xs },
  comingSoonSub: { fontSize: typography.sizes.sm, color: colors.gray400, marginBottom: spacing.md },
  comingSoonItem: { paddingVertical: spacing.xs },
  comingSoonText: { fontSize: typography.sizes.sm, color: colors.gray500 },
});
