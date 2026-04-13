import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { collection, query, orderBy, onSnapshot, limit } from 'firebase/firestore';
import { db } from '../services/firebase';
import { colors, typography, spacing, radius, shadows } from '../theme';

function formatDate(ts: any): string {
  if (!ts) return '';
  const date = ts.toDate ? ts.toDate() : new Date(ts);
  return date.toLocaleDateString('da-DK', { weekday: 'long', day: 'numeric', month: 'long' });
}

function PositionBadge({ pos }: { pos: number }) {
  const colors_map: Record<number, [string, string]> = {
    1: ['#FEF3C7', '#92400E'],
    2: ['#F3F4F6', '#374151'],
    3: ['#FEF3C7', '#78350F'],
  };
  const [bg, fg] = colors_map[pos] ?? ['#F9FAFB', '#6B7280'];
  return (
    <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 11, fontWeight: '700', color: fg }}>{pos}</Text>
    </View>
  );
}

function TagChange({ prev, next }: { prev: number; next: number }) {
  const improved = next < prev;
  const same = next === prev;
  return (
    <Text style={{ fontSize: 12, color: same ? colors.gray400 : improved ? colors.success : colors.error, fontWeight: '500' }}>
      #{prev} → #{next}
    </Text>
  );
}

function RoundCard({ round }: { round: any }) {
  const isTeams = round.format === 'teams';
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.cardDate}>{formatDate(round.date)}</Text>
          <Text style={styles.cardCourse}>{round.courseName}</Text>
        </View>
        <View style={[styles.formatBadge, isTeams && styles.formatBadgeTeam]}>
          <Text style={[styles.formatBadgeText, isTeams && styles.formatBadgeTextTeam]}>
            {isTeams ? 'Hold' : `${round.results?.length ?? 0} spillere`}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      {isTeams
        ? round.teamResults?.map((team: any, i: number) => (
            <View key={i} style={styles.playerRow}>
              <PositionBadge pos={team.position} />
              <Text style={styles.playerName}>{team.teamName || team.members?.map((m: any) => m.userName).join(' & ')}</Text>
            </View>
          ))
        : round.results?.map((r: any, i: number) => (
            <View key={i} style={styles.playerRow}>
              <PositionBadge pos={r.position} />
              <Text style={styles.playerName}>{r.userName}</Text>
              <TagChange prev={r.previousTagNumber} next={r.newTagNumber} />
            </View>
          ))}
    </View>
  );
}

export default function RoundsScreen() {
  const [rounds, setRounds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'rounds'), orderBy('date', 'desc'), limit(30));
    const unsub = onSnapshot(q, (snap) => {
      setRounds(snap.docs.map((d) => d.data()));
      setLoading(false);
      setRefreshing(false);
    });
    return unsub;
  }, []);

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Runder</Text>
        <Text style={styles.headerSub}>Seneste {rounds.length} runder</Text>
      </View>
      <FlatList
        data={rounds}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <RoundCard round={item} />}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRefreshing(true)} tintColor={colors.primary} />}
        ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyText}>Ingen runder endnu — spil den første!</Text></View>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: colors.primary, paddingTop: 56, paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
  headerTitle: { fontSize: typography.sizes.xxxl, fontWeight: '800', color: colors.white },
  headerSub: { fontSize: typography.sizes.sm, color: colors.accentLight, marginTop: 2 },
  list: { padding: spacing.lg },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadows.sm },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  cardDate: { fontSize: typography.sizes.md, fontWeight: '600', color: colors.black, textTransform: 'capitalize' },
  cardCourse: { fontSize: typography.sizes.sm, color: colors.gray500, marginTop: 2 },
  formatBadge: { backgroundColor: colors.successLight, paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full },
  formatBadgeTeam: { backgroundColor: '#EDE9FE' },
  formatBadgeText: { fontSize: 11, fontWeight: '600', color: colors.success },
  formatBadgeTextTeam: { color: '#5B21B6' },
  divider: { height: 0.5, backgroundColor: colors.border, marginBottom: spacing.md },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  playerName: { flex: 1, fontSize: typography.sizes.sm, color: colors.gray700 },
  empty: { alignItems: 'center', padding: spacing.xxxl },
  emptyText: { color: colors.gray400, fontSize: typography.sizes.md, textAlign: 'center' },
});
