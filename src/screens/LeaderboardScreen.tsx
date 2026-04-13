import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { colors, typography, spacing, radius, shadows } from '../theme';

function TagBadge({ number }: { number: number }) {
  let bg = colors.gray100;
  let textColor = colors.gray600;
  let size = 48;

  if (number === 1) { bg = colors.goldLight; textColor = colors.goldText; }
  else if (number === 2) { bg = colors.silverLight; textColor = colors.silverText; }
  else if (number === 3) { bg = colors.bronzeLight; textColor = colors.bronzeText; }

  return (
    <View style={[styles.badge, { backgroundColor: bg, width: size, height: size }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>#{number}</Text>
    </View>
  );
}

export default function LeaderboardScreen() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'users'),
      where('currentTagNumber', '!=', null),
      orderBy('currentTagNumber')
    );
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map((d) => d.data());
      setUsers(data);
      setLoading(false);
      setRefreshing(false);
    });
    return unsub;
  }, []);

  function renderItem({ item, index }: { item: any; index: number }) {
    return (
      <View style={[styles.card, index === 0 && styles.cardFirst]}>
        <TagBadge number={item.currentTagNumber} />
        <View style={styles.info}>
          <View style={[styles.avatarCircle, { backgroundColor: item.avatarColor || colors.primary }]}>
            <Text style={styles.avatarText}>{item.initials}</Text>
          </View>
          <View style={styles.nameArea}>
            <Text style={styles.name}>{item.displayName}</Text>
            <Text style={styles.meta}>
              {item.roundsPlayed ?? 0} runder · Bedste #{item.bestTagNumber ?? '–'}
            </Text>
          </View>
        </View>
        {item.currentTagNumber === 1 && (
          <View style={styles.crownBadge}>
            <Text style={styles.crownText}>👑</Text>
          </View>
        )}
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bag Tags</Text>
        <Text style={styles.headerSub}>{users.length} aktive spillere</Text>
      </View>
      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => setRefreshing(true)}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Ingen spillere med bag tag endnu</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    backgroundColor: colors.primary,
    paddingTop: 56,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  headerTitle: { fontSize: typography.sizes.xxxl, fontWeight: '800', color: colors.white },
  headerSub: { fontSize: typography.sizes.sm, color: colors.accentLight, marginTop: 2 },
  list: { padding: spacing.lg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.sm,
  },
  cardFirst: {
    borderWidth: 1.5,
    borderColor: colors.gold,
  },
  badge: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: typography.sizes.md, fontWeight: '700' },
  info: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  avatarText: { color: colors.white, fontSize: typography.sizes.sm, fontWeight: '700' },
  nameArea: { flex: 1 },
  name: { fontSize: typography.sizes.md, fontWeight: '600', color: colors.black },
  meta: { fontSize: typography.sizes.xs, color: colors.gray500, marginTop: 2 },
  crownBadge: { marginLeft: 'auto' },
  crownText: { fontSize: 20 },
  empty: { alignItems: 'center', padding: spacing.xxxl },
  emptyText: { color: colors.gray400, fontSize: typography.sizes.md },
});
