import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Switch, TextInput,
} from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { logoutUser } from '../services/authService';
import { assignInitialTag } from '../services/tagService';
import { colors, typography, spacing, radius, shadows } from '../theme';

export default function ProfileScreen() {
  const { userProfile, firebaseUser } = useAuth();
  const [assigning, setAssigning] = useState(false);
  const [tagInput, setTagInput] = useState('');

  if (!userProfile) return null;

  const hasTag = userProfile.currentTagNumber != null;

  async function handleAssignTag() {
    const num = parseInt(tagInput, 10);
    if (isNaN(num) || num < 1) { Alert.alert('Ugyldigt tag-nummer'); return; }
    setAssigning(true);
    try {
      await assignInitialTag(userProfile.id, userProfile.displayName, num);
      Alert.alert(`Bag tag #${num} tildelt!`);
      setTagInput('');
    } catch (e: any) {
      Alert.alert('Fejl', e.message);
    } finally {
      setAssigning(false);
    }
  }

  async function handleLogout() {
    Alert.alert('Log ud', 'Er du sikker på at du vil logge ud?', [
      { text: 'Annuller', style: 'cancel' },
      { text: 'Log ud', style: 'destructive', onPress: logoutUser },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profil</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={[styles.avatar, { backgroundColor: userProfile.avatarColor }]}>
            <Text style={styles.avatarText}>{userProfile.initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{userProfile.displayName}</Text>
            <Text style={styles.profileEmail}>{userProfile.email}</Text>
            {hasTag ? (
              <View style={styles.tagPill}>
                <Text style={styles.tagPillText}>Bag Tag #{userProfile.currentTagNumber}</Text>
              </View>
            ) : (
              <View style={[styles.tagPill, styles.tagPillGray]}>
                <Text style={[styles.tagPillText, styles.tagPillTextGray]}>Intet bag tag</Text>
              </View>
            )}
          </View>
        </View>

        {/* Assign initial tag */}
        {!hasTag && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tildel bag tag</Text>
            <View style={styles.assignRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={tagInput}
                onChangeText={setTagInput}
                placeholder="Tag-nummer (fx 7)"
                placeholderTextColor={colors.gray400}
                keyboardType="number-pad"
              />
              <TouchableOpacity style={[styles.assignBtn, assigning && styles.btnDisabled]} onPress={handleAssignTag} disabled={assigning}>
                <Text style={styles.assignBtnText}>Tildel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Din statistik</Text>
          <View style={styles.statsGrid}>
            {[
              { label: 'Runder', value: userProfile.roundsPlayed ?? 0 },
              { label: 'Sejre', value: userProfile.wins ?? 0 },
              { label: 'Bedste tag', value: userProfile.bestTagNumber ? `#${userProfile.bestTagNumber}` : '–' },
              { label: 'Birdies', value: userProfile.totalBirdies ?? 0 },
            ].map((s) => (
              <View key={s.label} style={styles.statBox}>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Account section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Konto</Text>
          <View style={styles.menuCard}>
            <TouchableOpacity style={styles.menuItem}>
              <Text style={styles.menuText}>Skift adgangskode</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuItem}>
              <Text style={styles.menuText}>Notifikationer</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuItem}>
              <Text style={styles.menuText}>Baner (administrer)</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log ud</Text>
        </TouchableOpacity>

        <Text style={styles.version}>TagIt v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingTop: 56, paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
  headerTitle: { fontSize: typography.sizes.xxxl, fontWeight: '800', color: colors.white },
  body: { padding: spacing.lg, paddingBottom: 100 },
  profileCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, flexDirection: 'row', gap: spacing.lg, alignItems: 'center', ...shadows.md, marginBottom: spacing.lg },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 24, fontWeight: '800' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: typography.sizes.xl, fontWeight: '700', color: colors.black },
  profileEmail: { fontSize: typography.sizes.sm, color: colors.gray500, marginTop: 2, marginBottom: spacing.sm },
  tagPill: { alignSelf: 'flex-start', backgroundColor: colors.primaryLight, paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.full },
  tagPillGray: { backgroundColor: colors.gray100 },
  tagPillText: { color: colors.white, fontSize: typography.sizes.sm, fontWeight: '700' },
  tagPillTextGray: { color: colors.gray500 },
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: colors.gray500, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: spacing.sm },
  assignRow: { flexDirection: 'row', gap: spacing.sm },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, fontSize: typography.sizes.md, color: colors.black, backgroundColor: colors.surface },
  assignBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.lg, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  assignBtnText: { color: colors.white, fontWeight: '700', fontSize: typography.sizes.md },
  btnDisabled: { opacity: 0.5 },
  statsGrid: { flexDirection: 'row', gap: spacing.sm },
  statBox: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', ...shadows.sm },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  menuCard: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadows.sm },
  menuItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg },
  menuText: { fontSize: typography.sizes.md, color: colors.black },
  menuArrow: { fontSize: 20, color: colors.gray300 },
  menuDivider: { height: 0.5, backgroundColor: colors.border, marginLeft: spacing.lg },
  logoutBtn: { backgroundColor: colors.errorLight, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', marginBottom: spacing.lg },
  logoutText: { color: colors.error, fontSize: typography.sizes.md, fontWeight: '700' },
  version: { textAlign: 'center', fontSize: typography.sizes.xs, color: colors.gray300 },
});
