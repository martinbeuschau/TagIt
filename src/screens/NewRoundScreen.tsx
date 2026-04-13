import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, TextInput,
} from 'react-native';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { saveRound, calculateSinglesTagSwap, RoundPlayer } from '../services/tagService';
import { colors, typography, spacing, radius, shadows } from '../theme';

const COURSES = [
  'Krogerup Disc Golf',
  'Fælledparken DGC',
  'Randers DGK',
  'Silkeborg DGC',
  'Vejle DGC',
];

export default function NewRoundScreen() {
  const [format, setFormat] = useState<'singles' | 'teams'>('singles');
  const [course, setCourse] = useState(COURSES[0]);
  const [showCourseList, setShowCourseList] = useState(false);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [positions, setPositions] = useState<Record<string, number>>({});
  const [teams, setTeams] = useState<Record<string, string>>({});
  const [teamNames, setTeamNames] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<'setup' | 'positions' | 'preview'>('setup');

  useEffect(() => {
    async function loadUsers() {
      setLoading(true);
      const q = query(collection(db, 'users'), where('currentTagNumber', '!=', null), orderBy('currentTagNumber'));
      const snap = await getDocs(q);
      setAllUsers(snap.docs.map((d) => d.data()));
      setLoading(false);
    }
    loadUsers();
  }, []);

  function togglePlayer(userId: string) {
    setSelectedPlayers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }

  function setPosition(userId: string, pos: number) {
    setPositions((prev) => ({ ...prev, [userId]: pos }));
  }

  function buildPreview() {
    const players = selectedPlayers.map((uid) => {
      const user = allUsers.find((u) => u.id === uid)!;
      return {
        userId: uid,
        userName: user.displayName,
        currentTag: user.currentTagNumber,
        position: positions[uid] ?? 99,
      } as RoundPlayer;
    });

    if (format === 'singles') {
      const result = calculateSinglesTagSwap(players);
      setPreview(result.map((r) => ({ ...r, newTag: (r as any).newTag })));
    } else {
      // Team preview logic
      const teamGroups: Record<string, RoundPlayer[]> = {};
      players.forEach((p) => {
        const tId = teams[p.userId] ?? 'solo';
        if (!teamGroups[tId]) teamGroups[tId] = [];
        teamGroups[tId].push(p);
      });
      setPreview(players);
    }
    setStep('preview');
  }

  async function handleSave() {
    setSaving(true);
    try {
      const players = selectedPlayers.map((uid) => {
        const user = allUsers.find((u) => u.id === uid)!;
        return {
          userId: uid,
          userName: user.displayName,
          currentTag: user.currentTagNumber,
          position: positions[uid] ?? 99,
        } as RoundPlayer;
      });
      await saveRound(format, course, course.toLowerCase().replace(/\s/g, '_'), players);
      Alert.alert('Runde gemt!', 'Bag tags er opdateret.', [{ text: 'OK', onPress: () => { setStep('setup'); setSelectedPlayers([]); setPositions({}); } }]);
    } catch (e: any) {
      Alert.alert('Fejl', e.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ny runde</Text>
        <View style={styles.steps}>
          {['Spillere', 'Placeringer', 'Bekræft'].map((s, i) => (
            <View key={s} style={styles.stepItem}>
              <View style={[styles.stepDot, step === ['setup', 'positions', 'preview'][i] && styles.stepDotActive]}>
                <Text style={[styles.stepNum, step === ['setup', 'positions', 'preview'][i] && styles.stepNumActive]}>{i + 1}</Text>
              </View>
              <Text style={styles.stepLabel}>{s}</Text>
            </View>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {step === 'setup' && (
          <>
            {/* Format toggle */}
            <Text style={styles.sectionLabel}>Format</Text>
            <View style={styles.formatRow}>
              {(['singles', 'teams'] as const).map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.formatBtn, format === f && styles.formatBtnActive]}
                  onPress={() => setFormat(f)}
                >
                  <Text style={[styles.formatBtnText, format === f && styles.formatBtnTextActive]}>
                    {f === 'singles' ? 'Enkeltvis' : 'Hold'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Course */}
            <Text style={styles.sectionLabel}>Bane</Text>
            <TouchableOpacity style={styles.courseSelector} onPress={() => setShowCourseList(!showCourseList)}>
              <Text style={styles.courseSelectorText}>{course}</Text>
              <Text style={styles.chevron}>{showCourseList ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {showCourseList && (
              <View style={styles.courseList}>
                {COURSES.map((c) => (
                  <TouchableOpacity key={c} style={styles.courseItem} onPress={() => { setCourse(c); setShowCourseList(false); }}>
                    <Text style={[styles.courseItemText, c === course && styles.courseItemTextActive]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Player selection */}
            <Text style={styles.sectionLabel}>Vælg spillere</Text>
            {allUsers.map((user) => {
              const selected = selectedPlayers.includes(user.id);
              return (
                <TouchableOpacity
                  key={user.id}
                  style={[styles.playerCard, selected && styles.playerCardSelected]}
                  onPress={() => togglePlayer(user.id)}
                >
                  <View style={[styles.avatar, { backgroundColor: user.avatarColor }]}>
                    <Text style={styles.avatarText}>{user.initials}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.playerName}>{user.displayName}</Text>
                    <Text style={styles.playerTag}>Bag tag #{user.currentTagNumber}</Text>
                  </View>
                  <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                    {selected && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={[styles.nextBtn, selectedPlayers.length < 2 && styles.btnDisabled]}
              disabled={selectedPlayers.length < 2}
              onPress={() => setStep('positions')}
            >
              <Text style={styles.nextBtnText}>Næste → Angiv placeringer</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 'positions' && (
          <>
            <Text style={styles.sectionLabel}>Hvem endte hvor?</Text>
            <Text style={styles.hint}>1 = vinder, {selectedPlayers.length} = sidst</Text>

            {selectedPlayers.map((uid, idx) => {
              const user = allUsers.find((u) => u.id === uid)!;
              if (!user) return null;
              return (
                <View key={uid} style={styles.posCard}>
                  <View style={[styles.avatar, { backgroundColor: user.avatarColor }]}>
                    <Text style={styles.avatarText}>{user.initials}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.playerName}>{user.displayName}</Text>
                    <Text style={styles.playerTag}>Nuværende: #{user.currentTagNumber}</Text>
                  </View>
                  <View style={styles.posButtons}>
                    {selectedPlayers.map((_, i) => (
                      <TouchableOpacity
                        key={i}
                        style={[styles.posBtn, positions[uid] === i + 1 && styles.posBtnActive]}
                        onPress={() => setPosition(uid, i + 1)}
                      >
                        <Text style={[styles.posBtnText, positions[uid] === i + 1 && styles.posBtnTextActive]}>{i + 1}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              );
            })}

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.backBtn} onPress={() => setStep('setup')}>
                <Text style={styles.backBtnText}>← Tilbage</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.nextBtn, { flex: 1 }, Object.keys(positions).length < selectedPlayers.length && styles.btnDisabled]}
                disabled={Object.keys(positions).length < selectedPlayers.length}
                onPress={buildPreview}
              >
                <Text style={styles.nextBtnText}>Se resultat →</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {step === 'preview' && (
          <>
            <Text style={styles.sectionLabel}>Tag-bytte oversigt</Text>
            <Text style={styles.hint}>Bekræft at resultaterne ser korrekte ud</Text>

            {preview.sort((a, b) => a.position - b.position).map((p) => {
              const improved = p.newTag < p.currentTag;
              const same = p.newTag === p.currentTag;
              return (
                <View key={p.userId} style={styles.previewCard}>
                  <View style={styles.previewPos}>
                    <Text style={styles.previewPosText}>{p.position}.</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.playerName}>{p.userName}</Text>
                  </View>
                  <View style={styles.tagChange}>
                    <Text style={styles.tagOld}>#{p.currentTag}</Text>
                    <Text style={styles.tagArrow}>→</Text>
                    <Text style={[styles.tagNew, { color: same ? colors.gray400 : improved ? colors.success : colors.error }]}>
                      #{p.newTag}
                    </Text>
                  </View>
                </View>
              );
            })}

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.backBtn} onPress={() => setStep('positions')}>
                <Text style={styles.backBtnText}>← Ret</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.nextBtn, { flex: 1, backgroundColor: colors.success }]} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.nextBtnText}>Gem runde ✓</Text>}
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: colors.primary, paddingTop: 56, paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
  headerTitle: { fontSize: typography.sizes.xxxl, fontWeight: '800', color: colors.white, marginBottom: spacing.lg },
  steps: { flexDirection: 'row', gap: spacing.xl },
  stepItem: { alignItems: 'center', gap: 4 },
  stepDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: colors.accent },
  stepNum: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  stepNumActive: { color: colors.white },
  stepLabel: { fontSize: 10, color: 'rgba(255,255,255,0.6)' },
  body: { padding: spacing.lg, paddingBottom: 80 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: colors.gray500, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: spacing.sm, marginTop: spacing.lg },
  hint: { fontSize: typography.sizes.sm, color: colors.gray400, marginBottom: spacing.md, marginTop: -spacing.xs },
  formatRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  formatBtn: { flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  formatBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  formatBtnText: { fontSize: typography.sizes.md, fontWeight: '500', color: colors.gray600 },
  formatBtnTextActive: { color: colors.white, fontWeight: '700' },
  courseSelector: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, marginBottom: 4 },
  courseSelectorText: { fontSize: typography.sizes.md, color: colors.black },
  chevron: { color: colors.gray400 },
  courseList: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.sm, overflow: 'hidden' },
  courseItem: { padding: spacing.lg, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  courseItemText: { fontSize: typography.sizes.md, color: colors.gray700 },
  courseItemTextActive: { color: colors.primary, fontWeight: '700' },
  playerCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.sm, gap: spacing.md, borderWidth: 1.5, borderColor: 'transparent', ...shadows.sm },
  playerCardSelected: { borderColor: colors.primary, backgroundColor: '#F0F9F4' },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: typography.sizes.sm, fontWeight: '700' },
  playerName: { fontSize: typography.sizes.md, fontWeight: '600', color: colors.black },
  playerTag: { fontSize: typography.sizes.xs, color: colors.gray500, marginTop: 2 },
  checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkboxSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkmark: { color: colors.white, fontSize: 13, fontWeight: '700' },
  posCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.md, ...shadows.sm },
  posButtons: { flexDirection: 'row', gap: 6 },
  posBtn: { width: 32, height: 32, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  posBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  posBtnText: { fontSize: 13, fontWeight: '600', color: colors.gray600 },
  posBtnTextActive: { color: colors.white },
  previewCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.sm, gap: spacing.md, ...shadows.sm },
  previewPos: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center' },
  previewPosText: { fontSize: 13, fontWeight: '700', color: colors.gray600 },
  tagChange: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tagOld: { fontSize: typography.sizes.sm, color: colors.gray400 },
  tagArrow: { fontSize: typography.sizes.sm, color: colors.gray300 },
  tagNew: { fontSize: typography.sizes.md, fontWeight: '700' },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  nextBtn: { backgroundColor: colors.primary, height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', flex: 1 },
  nextBtnText: { color: colors.white, fontSize: typography.sizes.md, fontWeight: '700' },
  btnDisabled: { opacity: 0.4 },
  backBtn: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  backBtnText: { color: colors.gray600, fontSize: typography.sizes.md, fontWeight: '500' },
});
