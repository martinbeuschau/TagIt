import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, Animated, Dimensions,
} from 'react-native';
import { colors, typography, spacing, radius, shadows } from '../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface HoleScore {
  hole: number;
  par: number;
  distance: number;
  score: number | null;
}

interface Player {
  userId: string;
  userName: string;
  initials: string;
  avatarColor: string;
}

interface ScorecardProps {
  players: Player[];
  holeData: { number: number; par: number; distance: number }[];
  layoutName: string;
  courseName: string;
  onComplete: (scores: Record<string, HoleScore[]>) => void;
  onCancel: () => void;
}

function scoreLabel(score: number | null, par: number): { label: string; color: string; bg: string } {
  if (score === null) return { label: '–', color: colors.gray400, bg: 'transparent' };
  const diff = score - par;
  if (score === 1)          return { label: 'Ace!', color: '#7C3AED', bg: '#EDE9FE' };
  if (diff <= -2)           return { label: 'Eagle', color: '#D97706', bg: '#FEF3C7' };
  if (diff === -1)          return { label: 'Birdie', color: '#059669', bg: '#D1FAE5' };
  if (diff === 0)           return { label: 'Par', color: colors.gray600, bg: colors.gray100 };
  if (diff === 1)           return { label: 'Bogey', color: '#DC2626', bg: '#FEE2E2' };
  if (diff === 2)           return { label: 'D.Bogey', color: '#991B1B', bg: '#FEE2E2' };
  return { label: `+${diff}`, color: '#7F1D1D', bg: '#FEE2E2' };
}

function ScoreButton({ value, par, onPress, active }: { value: number; par: number; onPress: () => void; active: boolean }) {
  const diff = value - par;
  let bg = colors.gray100;
  let fg = colors.gray600;
  if (active) {
    if (value === 1)    { bg = '#7C3AED'; fg = '#fff'; }
    else if (diff <= -2){ bg = '#D97706'; fg = '#fff'; }
    else if (diff === -1){ bg = '#059669'; fg = '#fff'; }
    else if (diff === 0) { bg = colors.gray500; fg = '#fff'; }
    else if (diff === 1) { bg = '#DC2626'; fg = '#fff'; }
    else                 { bg = '#7F1D1D'; fg = '#fff'; }
  }
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.scoreBtn, { backgroundColor: bg }]}
    >
      <Text style={[styles.scoreBtnText, { color: active ? fg : colors.gray500 }]}>{value}</Text>
    </TouchableOpacity>
  );
}

export default function ScorecardScreen({ players, holeData, layoutName, courseName, onComplete, onCancel }: ScorecardProps) {
  const [currentHole, setCurrentHole] = useState(0);
  const [scores, setScores] = useState<Record<string, (number | null)[]>>(
    () => Object.fromEntries(players.map(p => [p.userId, new Array(holeData.length).fill(null)]))
  );
  const scrollRef = useRef<ScrollView>(null);

  const hole = holeData[currentHole];
  const totalHoles = holeData.length;
  const progress = (currentHole / totalHoles) * 100;

  function setScore(userId: string, score: number) {
    setScores(prev => {
      const playerScores = [...prev[userId]];
      playerScores[currentHole] = playerScores[currentHole] === score ? null : score;
      return { ...prev, [userId]: playerScores };
    });
  }

  function goNext() {
    if (currentHole < totalHoles - 1) {
      setCurrentHole(h => h + 1);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    } else {
      handleFinish();
    }
  }

  function goPrev() {
    if (currentHole > 0) setCurrentHole(h => h - 1);
  }

  function handleFinish() {
    const missing = players.some(p => scores[p.userId].some(s => s === null));
    if (missing) {
      Alert.alert(
        'Manglende scores',
        'Ikke alle huller er udfyldt. Vil du afslutte alligevel?',
        [
          { text: 'Nej, fortsæt', style: 'cancel' },
          { text: 'Afslut', onPress: () => submitScores() },
        ]
      );
    } else {
      submitScores();
    }
  }

  function submitScores() {
    const result: Record<string, HoleScore[]> = {};
    for (const player of players) {
      result[player.userId] = holeData.map((h, i) => ({
        hole: h.number,
        par: h.par,
        distance: h.distance,
        score: scores[player.userId][i],
      }));
    }
    onComplete(result);
  }

  function getTotalScore(userId: string): { total: number; toPar: number } {
    const playerScores = scores[userId].filter(s => s !== null) as number[];
    const filledHoles = holeData.slice(0, playerScores.length);
    const parSoFar = filledHoles.reduce((s, h) => s + h.par, 0);
    const total = playerScores.reduce((s, v) => s + v, 0);
    return { total, toPar: total - parSoFar };
  }

  const scoreRange = Array.from({ length: hole.par + 4 }, (_, i) => i + 1);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>✕</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.courseName}>{courseName}</Text>
          <Text style={styles.layoutName}>{layoutName}</Text>
        </View>
        <TouchableOpacity onPress={handleFinish} style={styles.doneBtn}>
          <Text style={styles.doneText}>Afslut</Text>
        </TouchableOpacity>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress}%` }]} />
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.body}>
        {/* Hole info */}
        <View style={styles.holeHeader}>
          <View style={styles.holeNumberCircle}>
            <Text style={styles.holeNumberText}>{currentHole + 1}</Text>
            <Text style={styles.holeNumberLabel}>hul</Text>
          </View>
          <View style={styles.holeDetails}>
            <View style={styles.holeDetailRow}>
              <Text style={styles.holeDetailLabel}>Par</Text>
              <Text style={styles.holeDetailValue}>{hole.par}</Text>
            </View>
            <View style={styles.holeDetailRow}>
              <Text style={styles.holeDetailLabel}>Distance</Text>
              <Text style={styles.holeDetailValue}>{hole.distance} ft</Text>
            </View>
          </View>
          <Text style={styles.holeProgress}>{currentHole + 1} / {totalHoles}</Text>
        </View>

        {/* Score input per player */}
        {players.map((player) => {
          const playerScore = scores[player.userId][currentHole];
          const { toPar } = getTotalScore(player.userId);
          const label = scoreLabel(playerScore, hole.par);

          return (
            <View key={player.userId} style={styles.playerScoreCard}>
              <View style={styles.playerScoreHeader}>
                <View style={[styles.avatar, { backgroundColor: player.avatarColor }]}>
                  <Text style={styles.avatarText}>{player.initials}</Text>
                </View>
                <Text style={styles.playerScoreName}>{player.userName}</Text>
                <View style={styles.totalBadge}>
                  <Text style={styles.totalBadgeText}>
                    {toPar === 0 ? 'E' : toPar > 0 ? `+${toPar}` : `${toPar}`}
                  </Text>
                </View>
                {playerScore !== null && (
                  <View style={[styles.scoreLabelBadge, { backgroundColor: label.bg }]}>
                    <Text style={[styles.scoreLabelText, { color: label.color }]}>{label.label}</Text>
                  </View>
                )}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scoreBtnsScroll}>
                <View style={styles.scoreBtns}>
                  {scoreRange.map(v => (
                    <ScoreButton
                      key={v}
                      value={v}
                      par={hole.par}
                      active={playerScore === v}
                      onPress={() => setScore(player.userId, v)}
                    />
                  ))}
                </View>
              </ScrollView>
            </View>
          );
        })}

        {/* Scorecard summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Scorecard</Text>
          <View style={styles.summaryTable}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryCell, styles.summaryCellHeader, { flex: 2 }]}>Spiller</Text>
              {holeData.map((h, i) => (
                <Text key={i} style={[styles.summaryCell, styles.summaryCellHeader, i === currentHole && styles.summaryCellActive]}>
                  {h.number}
                </Text>
              ))}
              <Text style={[styles.summaryCell, styles.summaryCellHeader]}>Tot</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryCell, styles.summaryCellGray, { flex: 2 }]}>Par</Text>
              {holeData.map((h, i) => (
                <Text key={i} style={[styles.summaryCell, styles.summaryCellGray]}>{h.par}</Text>
              ))}
              <Text style={[styles.summaryCell, styles.summaryCellGray]}>
                {holeData.reduce((s, h) => s + h.par, 0)}
              </Text>
            </View>
            {players.map(player => {
              const playerScores = scores[player.userId];
              const filledScores = playerScores.filter(s => s !== null) as number[];
              const total = filledScores.reduce((s, v) => s + v, 0);
              return (
                <View key={player.userId} style={styles.summaryRow}>
                  <Text style={[styles.summaryCell, { flex: 2, fontWeight: '600' }]} numberOfLines={1}>
                    {player.userName.split(' ')[0]}
                  </Text>
                  {holeData.map((h, i) => {
                    const s = playerScores[i];
                    const diff = s !== null ? s - h.par : null;
                    let cellBg = 'transparent';
                    if (diff !== null) {
                      if (diff <= -2) cellBg = '#FEF3C7';
                      else if (diff === -1) cellBg = '#D1FAE5';
                      else if (diff === 0) cellBg = 'transparent';
                      else if (diff >= 1) cellBg = '#FEE2E2';
                    }
                    return (
                      <View key={i} style={[styles.summaryCell, { backgroundColor: cellBg, borderRadius: 4, padding: 0 }]}>
                        <Text style={[styles.summaryCellText, i === currentHole && styles.summaryCellActive]}>
                          {s ?? '·'}
                        </Text>
                      </View>
                    );
                  })}
                  <Text style={[styles.summaryCell, { fontWeight: '700' }]}>
                    {total > 0 ? total : '–'}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Navigation */}
      <View style={styles.nav}>
        <TouchableOpacity
          style={[styles.navBtn, currentHole === 0 && styles.navBtnDisabled]}
          onPress={goPrev}
          disabled={currentHole === 0}
        >
          <Text style={styles.navBtnText}>← Hul {currentHole}</Text>
        </TouchableOpacity>
        <View style={styles.holeIndicators}>
          {holeData.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => setCurrentHole(i)}>
              <View style={[
                styles.holeDot,
                i === currentHole && styles.holeDotActive,
                scores[players[0]?.userId]?.[i] !== null && styles.holeDotFilled,
              ]} />
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={styles.navBtnNext} onPress={goNext}>
          <Text style={styles.navBtnNextText}>
            {currentHole === totalHoles - 1 ? 'Afslut ✓' : `Hul ${currentHole + 2} →`}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primary,
    paddingTop: 52,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: 'rgba(255,255,255,0.7)', fontSize: 18 },
  headerCenter: { flex: 1, alignItems: 'center' },
  courseName: { color: colors.white, fontSize: typography.sizes.md, fontWeight: '700' },
  layoutName: { color: colors.accentLight, fontSize: typography.sizes.xs, marginTop: 2 },
  doneBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  doneText: { color: colors.white, fontSize: typography.sizes.sm, fontWeight: '600' },
  progressTrack: { height: 3, backgroundColor: colors.gray200 },
  progressFill: { height: 3, backgroundColor: colors.accent },
  body: { padding: spacing.lg, paddingBottom: 120 },

  holeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.md,
    gap: spacing.lg,
  },
  holeNumberCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  holeNumberText: { color: colors.white, fontSize: 26, fontWeight: '800', lineHeight: 30 },
  holeNumberLabel: { color: colors.accentLight, fontSize: 10, fontWeight: '600' },
  holeDetails: { flex: 1, gap: spacing.xs },
  holeDetailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  holeDetailLabel: { fontSize: typography.sizes.sm, color: colors.gray500 },
  holeDetailValue: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.black },
  holeProgress: { fontSize: typography.sizes.sm, color: colors.gray400, fontWeight: '500' },

  playerScoreCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  playerScoreHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  playerScoreName: { flex: 1, fontSize: typography.sizes.md, fontWeight: '600', color: colors.black },
  totalBadge: {
    backgroundColor: colors.gray100,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  totalBadgeText: { fontSize: 12, fontWeight: '700', color: colors.gray600 },
  scoreLabelBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full },
  scoreLabelText: { fontSize: 11, fontWeight: '700' },
  scoreBtnsScroll: { marginHorizontal: -spacing.xs },
  scoreBtns: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.xs },
  scoreBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreBtnText: { fontSize: typography.sizes.md, fontWeight: '700' },

  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    ...shadows.sm,
    overflow: 'hidden',
  },
  summaryTitle: { fontSize: 11, fontWeight: '700', color: colors.gray500, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: spacing.md },
  summaryTable: { gap: 6 },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryCell: { flex: 1, textAlign: 'center', fontSize: 11, color: colors.gray700, paddingVertical: 3 },
  summaryCellText: { fontSize: 11, color: colors.gray700, textAlign: 'center' },
  summaryCellHeader: { fontWeight: '700', color: colors.gray500, fontSize: 10 },
  summaryCellGray: { color: colors.gray400 },
  summaryCellActive: { color: colors.primary, fontWeight: '700' },

  nav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    paddingBottom: 28,
    gap: spacing.sm,
  },
  navBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  navBtnDisabled: { opacity: 0.3 },
  navBtnText: { fontSize: typography.sizes.sm, color: colors.gray600, fontWeight: '600' },
  navBtnNext: {
    flex: 1.5,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  navBtnNextText: { fontSize: typography.sizes.sm, color: colors.white, fontWeight: '700' },
  holeIndicators: {
    flexDirection: 'row',
    gap: 3,
    flexWrap: 'wrap',
    justifyContent: 'center',
    maxWidth: 80,
  },
  holeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gray200 },
  holeDotActive: { backgroundColor: colors.primary },
  holeDotFilled: { backgroundColor: colors.accentLight },
});
