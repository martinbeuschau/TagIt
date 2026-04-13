import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, Modal,
} from 'react-native';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { saveRound, calculateSinglesTagSwap, RoundPlayer } from '../services/tagService';
import { colors, typography, spacing, radius, shadows } from '../theme';
import ScorecardScreen from './ScorecardScreen';

type Step = 'setup' | 'players' | 'positions' | 'preview';

export default function NewRoundScreen() {
  const [step, setStep] = useState<Step>('setup');
  const [format, setFormat] = useState<'singles' | 'teams'>('singles');
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [selectedLayout, setSelectedLayout] = useState<any>(null);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showLayoutModal, setShowLayoutModal] = useState(false);
  const [scoringMode, setScoringMode] = useState<'hul_for_hul' | 'total' | 'ingen'>('ingen');
  const [showScorecard, setShowScorecard] = useState(false);
  const [holeScores, setHoleScores] = useState<Record<string, any[]>>({});
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [positions, setPositions] = useState<Record<string, number>>({});
  const [preview, setPreview] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [usersSnap, coursesSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), where('currentTagNumber', '!=', null), orderBy('currentTagNumber'))),
        getDocs(collection(db, 'courses')),
      ]);
      setAllUsers(usersSnap.docs.map(d => d.data()));
      const courseList = coursesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setCourses(courseList);
      if (courseList.length > 0) {
        setSelectedCourse(courseList[0]);
        setSelectedLayout((courseList[0] as any).layouts[0]);
      }
      setLoading(false);
    }
    load();
  }, []);

  function togglePlayer(uid: string) {
    setSelectedPlayers(prev => prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]);
  }

  function buildPreview() {
    const players = selectedPlayers.map(uid => {
      const user = allUsers.find(u => u.id === uid)!;
      // Solo round: position is always 1, tag stays the same
      const isSolo = selectedPlayers.length === 1;
      return { userId: uid, userName: user.displayName, currentTag: user.currentTagNumber, position: isSolo ? 1 : (positions[uid] ?? 99), newTag: isSolo ? user.currentTagNumber : undefined } as RoundPlayer;
    });
    setPreview(selectedPlayers.length === 1 ? players : calculateSinglesTagSwap(players));
    setStep('preview');
  }

  function handleScorecardComplete(scores: Record<string, any[]>) {
    setHoleScores(scores);
    setShowScorecard(false);
    const playerTotals = selectedPlayers.map(uid => {
      const total = (scores[uid] ?? []).reduce((s: number, h: any) => s + (h.score ?? 0), 0);
      return { uid, total };
    }).sort((a, b) => a.total - b.total);
    const newPositions: Record<string, number> = {};
    playerTotals.forEach((p, i) => { newPositions[p.uid] = i + 1; });
    setPositions(newPositions);
    // Solo round skips positions step
    if (selectedPlayers.length === 1) {
      setStep('preview');
    } else {
      setStep('positions');
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const players = selectedPlayers.map(uid => {
        const user = allUsers.find(u => u.id === uid)!;
        const playerHoles = holeScores[uid] ?? [];
        const birdies = playerHoles.filter((h: any) => h.score !== null && h.score - h.par === -1).length;
        const eagles = playerHoles.filter((h: any) => h.score !== null && h.score - h.par <= -2).length;
        const totalScore = playerHoles.reduce((s: number, h: any) => s + (h.score ?? 0), 0);
        return {
          userId: uid, userName: user.displayName, currentTag: user.currentTagNumber,
          position: positions[uid] ?? 99,
          score: totalScore > 0 ? totalScore - (selectedLayout?.par ?? 0) : null,
          birdies, eagles, holeScores: playerHoles,
        } as RoundPlayer;
      });
      await saveRound(format, selectedCourse?.name ?? 'Ukendt bane', selectedCourse?.id ?? 'unknown', players);
      Alert.alert('Runde gemt! 🎉', 'Bag tags er opdateret.', [
        { text: 'OK', onPress: () => { setStep('setup'); setSelectedPlayers([]); setPositions({}); setHoleScores({}); } },
      ]);
    } catch (e: any) {
      Alert.alert('Fejl', e.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <View style={s.centered}><ActivityIndicator size="large" color={colors.primary} /></View>;

  if (showScorecard && selectedLayout && selectedCourse) {
    const scorePlayers = selectedPlayers.map(uid => {
      const user = allUsers.find(u => u.id === uid)!;
      return { userId: uid, userName: user.displayName, initials: user.initials, avatarColor: user.avatarColor };
    });
    return (
      <ScorecardScreen
        players={scorePlayers}
        holeData={selectedLayout.holeData}
        layoutName={selectedLayout.name}
        courseName={selectedCourse.name}
        onComplete={handleScorecardComplete}
        onCancel={() => setShowScorecard(false)}
      />
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Ny runde</Text>
        <View style={s.stepRow}>
          {(['setup', 'players', 'positions', 'preview'] as Step[]).map((st, i) => (
            <View key={st} style={[s.stepDot, step === st && s.stepDotActive]}>
              <Text style={[s.stepNum, step === st && s.stepNumActive]}>{i + 1}</Text>
            </View>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={s.body}>

        {step === 'setup' && (
          <>
            <Text style={s.sectionLabel}>Format</Text>
            <View style={s.toggleRow}>
              {(['singles', 'teams'] as const).map(f => (
                <TouchableOpacity key={f} style={[s.toggleBtn, format === f && s.toggleBtnActive]} onPress={() => setFormat(f)}>
                  <Text style={[s.toggleBtnText, format === f && s.toggleBtnTextActive]}>{f === 'singles' ? 'Enkeltvis' : 'Hold'}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.sectionLabel}>Bane</Text>
            <TouchableOpacity style={s.selector} onPress={() => setShowCourseModal(true)}>
              <View style={{ flex: 1 }}>
                <Text style={s.selectorMain}>{selectedCourse?.name ?? 'Vælg bane'}</Text>
                <Text style={s.selectorSub}>{selectedCourse?.city}</Text>
              </View>
              <Text style={s.chevron}>›</Text>
            </TouchableOpacity>

            {selectedCourse && (<>
              <Text style={s.sectionLabel}>Layout</Text>
              <TouchableOpacity style={s.selector} onPress={() => setShowLayoutModal(true)}>
                <View style={[s.layoutDot, { backgroundColor: selectedLayout?.color ?? colors.gray300 }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.selectorMain}>{selectedLayout?.name ?? 'Vælg layout'}</Text>
                  <Text style={s.selectorSub}>{selectedLayout?.holes} huller · Par {selectedLayout?.par} · {selectedLayout?.difficulty}</Text>
                </View>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            </>)}

            <Text style={s.sectionLabel}>Scoreregistrering</Text>
            <View style={s.scoreModeCard}>
              {[
                { key: 'hul_for_hul', label: 'Hul for hul', sub: 'Scorecard under runden — birdies beregnes automatisk' },
                { key: 'total', label: 'Kun total', sub: 'Angiv samlet score bagefter' },
                { key: 'ingen', label: 'Ingen score', sub: 'Kun bag tag placering' },
              ].map(mode => (
                <TouchableOpacity key={mode.key} style={[s.scoreModeItem, scoringMode === mode.key && s.scoreModeItemActive]} onPress={() => setScoringMode(mode.key as any)}>
                  <View style={[s.radio, scoringMode === mode.key && s.radioActive]}>
                    {scoringMode === mode.key && <View style={s.radioDot} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.scoreLabel}>{mode.label}</Text>
                    <Text style={s.scoreSub}>{mode.sub}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={s.nextBtn} onPress={() => setStep('players')}>
              <Text style={s.nextBtnText}>Vælg spillere →</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 'players' && (
          <>
            <Text style={s.sectionLabel}>Vælg spillere ({selectedPlayers.length} valgt)</Text>
            {allUsers.map(user => {
              const selected = selectedPlayers.includes(user.id);
              return (
                <TouchableOpacity key={user.id} style={[s.playerCard, selected && s.playerCardSelected]} onPress={() => togglePlayer(user.id)}>
                  <View style={[s.avatar, { backgroundColor: user.avatarColor }]}><Text style={s.avatarText}>{user.initials}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.playerName}>{user.displayName}</Text>
                    <Text style={s.playerSub}>Bag tag #{user.currentTagNumber}</Text>
                  </View>
                  <View style={[s.checkbox, selected && s.checkboxSelected]}>
                    {selected && <Text style={s.checkmark}>✓</Text>}
                  </View>
                </TouchableOpacity>
              );
            })}
            <View style={s.btnRow}>
              <TouchableOpacity style={s.backBtn} onPress={() => setStep('setup')}><Text style={s.backBtnText}>← Tilbage</Text></TouchableOpacity>
              <TouchableOpacity
                style={[s.nextBtn, { flex: 1 }, selectedPlayers.length < 1 && s.btnDisabled]}
                disabled={selectedPlayers.length < 1}
                onPress={() => {
                  if (scoringMode === 'hul_for_hul' && selectedLayout) { setShowScorecard(true); }
                  else if (selectedPlayers.length === 1) { setPositions({ [selectedPlayers[0]]: 1 }); buildPreview(); }
                  else { setStep('positions'); }
                }}
              >
                <Text style={s.nextBtnText}>{scoringMode === 'hul_for_hul' ? 'Start scorecard →' : 'Angiv placeringer →'}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {step === 'positions' && (
          <>
            <Text style={s.sectionLabel}>Hvem endte hvor?</Text>
            <Text style={s.hint}>1 = vinder · {selectedPlayers.length} = sidst</Text>
            {selectedPlayers.map(uid => {
              const user = allUsers.find(u => u.id === uid)!;
              if (!user) return null;
              const total = (holeScores[uid] ?? []).reduce((sum: number, h: any) => sum + (h.score ?? 0), 0);
              const toPar = selectedLayout && total > 0 ? total - selectedLayout.par : null;
              return (
                <View key={uid} style={s.posCard}>
                  <View style={[s.avatar, { backgroundColor: user.avatarColor }]}><Text style={s.avatarText}>{user.initials}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.playerName}>{user.displayName}</Text>
                    {toPar !== null && <Text style={[s.playerSub, { color: toPar <= 0 ? colors.success : colors.error }]}>{toPar === 0 ? 'E' : toPar > 0 ? `+${toPar}` : `${toPar}`}</Text>}
                  </View>
                  <View style={s.posBtns}>
                    {selectedPlayers.map((_, i) => (
                      <TouchableOpacity key={i} style={[s.posBtn, positions[uid] === i + 1 && s.posBtnActive]} onPress={() => setPositions(p => ({ ...p, [uid]: i + 1 }))}>
                        <Text style={[s.posBtnText, positions[uid] === i + 1 && s.posBtnTextActive]}>{i + 1}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              );
            })}
            <View style={s.btnRow}>
              <TouchableOpacity style={s.backBtn} onPress={() => setStep('players')}><Text style={s.backBtnText}>← Tilbage</Text></TouchableOpacity>
              <TouchableOpacity style={[s.nextBtn, { flex: 1 }, Object.keys(positions).length < selectedPlayers.length && s.btnDisabled]} disabled={Object.keys(positions).length < selectedPlayers.length} onPress={buildPreview}>
                <Text style={s.nextBtnText}>Se resultat →</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {step === 'preview' && (
          <>
            <View style={s.previewBaneCard}>
              <Text style={s.previewBaneLabel}>Bane</Text>
              <Text style={s.previewBaneName}>{selectedCourse?.name}</Text>
              <Text style={s.previewBaneSub}>{selectedLayout?.name} · Par {selectedLayout?.par}</Text>
            </View>
            <Text style={s.sectionLabel}>{selectedPlayers.length === 1 ? 'Din runde' : 'Tag-bytte'}</Text>
            {selectedPlayers.length === 1 && (
              <View style={[s.previewCard, { backgroundColor: '#F0F9F4', borderWidth: 1, borderColor: colors.accent }]}>
                <Text style={{ fontSize: 24 }}>🥏</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.playerName}>Solorunde registreret</Text>
                  <Text style={s.playerSub}>Bag tag #{ preview[0]?.currentTag } forbliver dit</Text>
                </View>
              </View>
            )}
            {[...preview].sort((a, b) => a.position - b.position).map(p => {
              const improved = (p as any).newTag < p.currentTag;
              const same = (p as any).newTag === p.currentTag;
              const total = (holeScores[p.userId] ?? []).reduce((sum: number, h: any) => sum + (h.score ?? 0), 0);
              const toPar = selectedLayout && total > 0 ? total - selectedLayout.par : null;
              if (selectedPlayers.length === 1) return null;
              return (
                <View key={p.userId} style={s.previewCard}>
                  <View style={s.previewPos}><Text style={s.previewPosText}>{p.position}.</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.playerName}>{p.userName}</Text>
                    {toPar !== null && <Text style={[s.playerSub, { color: toPar <= 0 ? colors.success : colors.error }]}>{toPar === 0 ? 'E' : toPar > 0 ? `+${toPar}` : `${toPar}`}</Text>}
                  </View>
                  <View style={s.tagChange}>
                    <Text style={s.tagOld}>#{p.currentTag}</Text>
                    <Text style={s.tagArrow}>→</Text>
                    <Text style={[s.tagNew, { color: same ? colors.gray400 : improved ? colors.success : colors.error }]}>#{(p as any).newTag}</Text>
                  </View>
                </View>
              );
            })}
            <View style={s.btnRow}>
              <TouchableOpacity style={s.backBtn} onPress={() => selectedPlayers.length === 1 ? setStep('players') : setStep('positions')}><Text style={s.backBtnText}>← Ret</Text></TouchableOpacity>
              <TouchableOpacity style={[s.nextBtn, { flex: 1, backgroundColor: colors.success }]} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color={colors.white} /> : <Text style={s.nextBtnText}>Gem runde ✓</Text>}
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>

      <Modal visible={showCourseModal} animationType="slide" presentationStyle="pageSheet">
        <View style={s.modal}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>Vælg bane</Text>
            <TouchableOpacity onPress={() => setShowCourseModal(false)}><Text style={s.modalClose}>Luk</Text></TouchableOpacity>
          </View>
          <ScrollView>
            {courses.map(course => (
              <TouchableOpacity key={course.id} style={[s.modalItem, selectedCourse?.id === course.id && s.modalItemActive]}
                onPress={() => { setSelectedCourse(course); setSelectedLayout(course.layouts[0]); setShowCourseModal(false); }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.modalItemTitle}>{course.name}</Text>
                  <Text style={s.modalItemSub}>{course.city} · {course.layouts.length} layouts</Text>
                </View>
                {selectedCourse?.id === course.id && <Text style={s.modalItemCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={showLayoutModal} animationType="slide" presentationStyle="pageSheet">
        <View style={s.modal}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>Vælg layout</Text>
            <TouchableOpacity onPress={() => setShowLayoutModal(false)}><Text style={s.modalClose}>Luk</Text></TouchableOpacity>
          </View>
          <ScrollView>
            {selectedCourse?.layouts?.map((layout: any) => (
              <TouchableOpacity key={layout.id} style={[s.modalItem, selectedLayout?.id === layout.id && s.modalItemActive]}
                onPress={() => { setSelectedLayout(layout); setShowLayoutModal(false); }}>
                <View style={[s.layoutDot, { backgroundColor: layout.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.modalItemTitle}>{layout.name}</Text>
                  <Text style={s.modalItemSub}>{layout.holes} huller · Par {layout.par} · {layout.difficulty}</Text>
                </View>
                {selectedLayout?.id === layout.id && <Text style={s.modalItemCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: colors.primary, paddingTop: 56, paddingBottom: spacing.lg, paddingHorizontal: spacing.xl },
  headerTitle: { fontSize: typography.sizes.xxxl, fontWeight: '800', color: colors.white, marginBottom: spacing.md },
  stepRow: { flexDirection: 'row', gap: spacing.sm },
  stepDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: colors.accent },
  stepNum: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  stepNumActive: { color: colors.white },
  body: { padding: spacing.lg, paddingBottom: 80 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: colors.gray500, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: spacing.sm, marginTop: spacing.lg },
  hint: { fontSize: typography.sizes.sm, color: colors.gray400, marginBottom: spacing.md, marginTop: -spacing.xs },
  toggleRow: { flexDirection: 'row', gap: spacing.sm },
  toggleBtn: { flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  toggleBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  toggleBtnText: { fontSize: typography.sizes.md, fontWeight: '500', color: colors.gray600 },
  toggleBtnTextActive: { color: colors.white, fontWeight: '700' },
  selector: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
  selectorMain: { fontSize: typography.sizes.md, fontWeight: '600', color: colors.black },
  selectorSub: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 2 },
  chevron: { fontSize: 22, color: colors.gray300 },
  layoutDot: { width: 14, height: 14, borderRadius: 7 },
  scoreModeCard: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadows.sm },
  scoreModeItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: spacing.md, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  scoreModeItemActive: { backgroundColor: '#F0F9F4' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  scoreLabel: { fontSize: typography.sizes.md, fontWeight: '600', color: colors.black },
  scoreSub: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 2 },
  playerCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.sm, gap: spacing.md, borderWidth: 1.5, borderColor: 'transparent', ...shadows.sm },
  playerCardSelected: { borderColor: colors.primary, backgroundColor: '#F0F9F4' },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: typography.sizes.sm, fontWeight: '700' },
  playerName: { fontSize: typography.sizes.md, fontWeight: '600', color: colors.black },
  playerSub: { fontSize: typography.sizes.xs, color: colors.gray500, marginTop: 2 },
  checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkboxSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkmark: { color: colors.white, fontSize: 13, fontWeight: '700' },
  posCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.md, ...shadows.sm },
  posBtns: { flexDirection: 'row', gap: 6 },
  posBtn: { width: 32, height: 32, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  posBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  posBtnText: { fontSize: 13, fontWeight: '600', color: colors.gray600 },
  posBtnTextActive: { color: colors.white },
  previewBaneCard: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  previewBaneLabel: { fontSize: 10, fontWeight: '700', color: colors.accentLight, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
  previewBaneName: { fontSize: typography.sizes.lg, fontWeight: '800', color: colors.white },
  previewBaneSub: { fontSize: typography.sizes.sm, color: colors.accentLight, marginTop: 2 },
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
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.xl, paddingTop: 24, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  modalTitle: { fontSize: typography.sizes.xl, fontWeight: '700', color: colors.black },
  modalClose: { fontSize: typography.sizes.md, color: colors.primary, fontWeight: '600' },
  modalItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.xl, borderBottomWidth: 0.5, borderBottomColor: colors.border, gap: spacing.md },
  modalItemActive: { backgroundColor: '#F0F9F4' },
  modalItemTitle: { fontSize: typography.sizes.md, fontWeight: '600', color: colors.black },
  modalItemSub: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 2 },
  modalItemCheck: { color: colors.primary, fontSize: 18, fontWeight: '700' },
});
