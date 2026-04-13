import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, TextInput, ActivityIndicator, Modal,
} from 'react-native';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { updateEmail, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { useAuth } from '../hooks/useAuth';
import { logoutUser } from '../services/authService';
import AdminScreen from './admin/AdminScreen';
import { assignInitialTag } from '../services/tagService';
import { db } from '../services/firebase';
import { auth } from '../services/firebase';
import { colors, typography, spacing, radius, shadows } from '../theme';

const AVATAR_COLORS = [
  '#2D6A4F','#1B4332','#1D9E75','#40916C',
  '#3B82F6','#1D4ED8','#7C3AED','#6D28D9',
  '#DB2777','#BE185D','#D97706','#B45309',
  '#EF4444','#B91C1C','#0891B2','#0E7490',
  '#65A30D','#4D7C0F','#C2410C','#9A3412',
];

export default function ProfileScreen() {
  const { userProfile, firebaseUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [tagName, setTagName] = useState('');
  const [avatarColor, setAvatarColor] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [assigningTag, setAssigningTag] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  if (!userProfile) return null;

  const isAdmin = userProfile.role === 'admin';
  const hasTag = userProfile.currentTagNumber != null;

  function startEditing() {
    setDisplayName(userProfile.displayName ?? '');
    setTagName(userProfile.tagName ?? '');
    setAvatarColor(userProfile.avatarColor ?? colors.primary);
    setNewEmail(userProfile.email ?? '');
    setEditing(true);
  }

  function getInitials(name: string): string {
    return name.trim().split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  }

  async function handleSave() {
    if (!displayName.trim()) { Alert.alert('Navn må ikke være tomt'); return; }
    setSaving(true);
    try {
      const updates: any = {
        tagName: tagName.trim() || null,
        avatarColor,
        updatedAt: serverTimestamp(),
      };
      // Kun admins må ændre navn og e-mail
      if (isAdmin) {
        if (displayName.trim()) {
          updates.displayName = displayName.trim();
          updates.initials = getInitials(displayName);
        }
        if (newEmail.trim() && newEmail.trim() !== userProfile.email && firebaseUser) {
          await updateEmail(firebaseUser, newEmail.trim());
          updates.email = newEmail.trim();
        }
      }
      await updateDoc(doc(db, 'users', userProfile.id), updates);
      setEditing(false);
      Alert.alert('Profil opdateret ✓');
    } catch (e: any) {
      if (e.code === 'auth/requires-recent-login') {
        Alert.alert('Sikkerhed', 'Log ud og ind igen for at ændre din e-mail.');
      } else {
        Alert.alert('Fejl', e.message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange() {
    if (!newPassword || !currentPassword) { Alert.alert('Udfyld alle felter'); return; }
    if (newPassword !== confirmPassword) { Alert.alert('Adgangskoderne matcher ikke'); return; }
    if (newPassword.length < 6) { Alert.alert('Adgangskoden skal være mindst 6 tegn'); return; }
    setPasswordSaving(true);
    try {
      const credential = EmailAuthProvider.credential(firebaseUser!.email!, currentPassword);
      await reauthenticateWithCredential(firebaseUser!, credential);
      await updatePassword(firebaseUser!, newPassword);
      setShowPasswordModal(false);
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      Alert.alert('Adgangskode ændret ✓');
    } catch (e: any) {
      if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') {
        Alert.alert('Forkert adgangskode', 'Din nuværende adgangskode er forkert.');
      } else {
        Alert.alert('Fejl', e.message);
      }
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleAssignTag() {
    const num = parseInt(tagInput, 10);
    if (isNaN(num) || num < 1) { Alert.alert('Ugyldigt tag-nummer'); return; }
    setAssigningTag(true);
    try {
      await assignInitialTag(userProfile.id, userProfile.displayName, num);
      Alert.alert(`Bag tag #${num} tildelt!`);
      setTagInput('');
    } catch (e: any) {
      Alert.alert('Fejl', e.message);
    } finally {
      setAssigningTag(false);
    }
  }

  if (showAdmin) {
    return <AdminScreen onClose={() => setShowAdmin(false)} />;
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Profil</Text>
        {isAdmin && <View style={s.adminBadge}><Text style={s.adminBadgeText}>Admin</Text></View>}
      </View>

      <ScrollView contentContainerStyle={s.body}>

        {/* Profil kort */}
        <View style={s.profileCard}>
          <View style={[s.avatar, { backgroundColor: editing ? avatarColor : userProfile.avatarColor }]}>
            <Text style={s.avatarText}>
              {editing ? getInitials(displayName || userProfile.displayName) : userProfile.initials}
            </Text>
          </View>
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{userProfile.displayName}</Text>
            {userProfile.tagName ? <Text style={s.profileTagName}>"{userProfile.tagName}"</Text> : null}
            <Text style={s.profileEmail}>{userProfile.email}</Text>
            <View style={s.pillRow}>
              {hasTag
                ? <View style={s.tagPill}><Text style={s.tagPillText}>Bag Tag #{userProfile.currentTagNumber}</Text></View>
                : <View style={[s.tagPill, s.tagPillGray]}><Text style={[s.tagPillText, s.tagPillGray2]}>Intet bag tag</Text></View>}
              {isAdmin && <View style={s.adminPill}><Text style={s.adminPillText}>⚙ Admin</Text></View>}
            </View>
          </View>
          {!editing && (
            <TouchableOpacity style={s.editBtn} onPress={startEditing}>
              <Text style={s.editBtnText}>Rediger</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Redigering */}
        {editing && (
          <View style={s.editCard}>
            <Text style={s.editTitle}>Rediger profil</Text>

            {/* Alle brugere kan ændre disse */}
            <View style={s.inputGroup}>
              <Text style={s.label}>Kaldenavn / Tag-navn</Text>
              <TextInput style={s.input} value={tagName} onChangeText={setTagName} placeholder='fx "Discmaster" eller "Eagle Eye"' placeholderTextColor={colors.gray400} autoCapitalize="none" />
              <Text style={s.inputHint}>Vises i kursiv under dit navn</Text>
            </View>

            <View style={s.inputGroup}>
              <Text style={s.label}>Avatar-farve</Text>
              <View style={s.colorGrid}>
                {AVATAR_COLORS.map(c => (
                  <TouchableOpacity key={c} onPress={() => setAvatarColor(c)}
                    style={[s.swatch, { backgroundColor: c }, avatarColor === c && s.swatchSelected]}>
                    {avatarColor === c && <Text style={s.swatchCheck}>✓</Text>}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Kun admin kan ændre navn og e-mail */}
            {isAdmin && (
              <>
                <View style={s.adminOnlyBanner}>
                  <Text style={s.adminOnlyText}>⚙ Kun synlig for admins</Text>
                </View>
                <View style={s.inputGroup}>
                  <Text style={s.label}>Fulde navn</Text>
                  <TextInput style={s.input} value={displayName} onChangeText={setDisplayName} placeholder="Dit navn" placeholderTextColor={colors.gray400} autoCapitalize="words" />
                </View>
                <View style={s.inputGroup}>
                  <Text style={s.label}>E-mail</Text>
                  <TextInput style={s.input} value={newEmail} onChangeText={setNewEmail} placeholder="din@email.dk" placeholderTextColor={colors.gray400} keyboardType="email-address" autoCapitalize="none" />
                </View>
              </>
            )}

            <View style={s.editBtnRow}>
              <TouchableOpacity style={s.cancelEditBtn} onPress={() => setEditing(false)}>
                <Text style={s.cancelEditBtnText}>Annuller</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.saveBtn, saving && s.btnDisabled]} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color={colors.white} size="small" /> : <Text style={s.saveBtnText}>Gem</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {!editing && (
          <>
            {/* Statistik */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>Din statistik</Text>
              <View style={s.statsGrid}>
                {[
                  { label: 'Runder', value: userProfile.roundsPlayed ?? 0 },
                  { label: 'Sejre', value: userProfile.wins ?? 0 },
                  { label: 'Bedste tag', value: userProfile.bestTagNumber ? `#${userProfile.bestTagNumber}` : '–' },
                  { label: 'Birdies', value: userProfile.totalBirdies ?? 0 },
                ].map(st => (
                  <View key={st.label} style={s.statBox}>
                    <Text style={s.statValue}>{st.value}</Text>
                    <Text style={s.statLabel}>{st.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Tildel tag */}
            {!hasTag && (
              <View style={s.section}>
                <Text style={s.sectionTitle}>Tildel bag tag</Text>
                <View style={s.assignRow}>
                  <TextInput style={[s.input, { flex: 1 }]} value={tagInput} onChangeText={setTagInput} placeholder="Tag-nummer (fx 7)" placeholderTextColor={colors.gray400} keyboardType="number-pad" />
                  <TouchableOpacity style={[s.saveBtn, { flex: 0, paddingHorizontal: spacing.lg }, assigningTag && s.btnDisabled]} onPress={handleAssignTag} disabled={assigningTag}>
                    <Text style={s.saveBtnText}>Tildel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Admin */}
            {isAdmin && (
              <View style={s.section}>
                <Text style={s.sectionTitle}>Admin</Text>
                <View style={s.menuCard}>
                  <TouchableOpacity style={s.menuItem} onPress={() => setShowAdmin(true)}>
                    <Text style={s.menuIcon}>⛳</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.menuText}>Admin panel</Text>
                      <Text style={s.menuSub}>Brugere, bag tags og baner</Text>
                    </View>
                    <Text style={s.menuArrow}>›</Text>
                  </TouchableOpacity>
                </View>
                <Text style={s.adminHint}>
                  {'Tildel admin til andre: Firestore → users → [uid] → role: "admin"'}
                </Text>
              </View>
            )}

            {/* Konto */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>Konto</Text>
              <View style={s.menuCard}>
                <TouchableOpacity style={s.menuItem} onPress={() => setShowPasswordModal(true)}>
                  <Text style={s.menuIcon}>🔒</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.menuText}>Skift adgangskode</Text>
                    <Text style={s.menuSub}>Kræver din nuværende kode</Text>
                  </View>
                  <Text style={s.menuArrow}>›</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={s.logoutBtn} onPress={() => Alert.alert('Log ud', 'Er du sikker?', [{ text: 'Annuller', style: 'cancel' }, { text: 'Log ud', style: 'destructive', onPress: logoutUser }])}>
              <Text style={s.logoutText}>Log ud</Text>
            </TouchableOpacity>
            <Text style={s.version}>TagIt v1.2</Text>
          </>
        )}
      </ScrollView>

      {/* Skift adgangskode modal */}
      <Modal visible={showPasswordModal} animationType="slide" presentationStyle="pageSheet">
        <View style={s.modal}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>Skift adgangskode</Text>
            <TouchableOpacity onPress={() => setShowPasswordModal(false)}><Text style={s.modalClose}>Annuller</Text></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={s.modalBody}>
            {[
              { label: 'Nuværende adgangskode', value: currentPassword, setter: setCurrentPassword },
              { label: 'Ny adgangskode', value: newPassword, setter: setNewPassword },
              { label: 'Bekræft ny adgangskode', value: confirmPassword, setter: setConfirmPassword },
            ].map(field => (
              <View key={field.label} style={s.inputGroup}>
                <Text style={s.label}>{field.label}</Text>
                <TextInput style={s.input} value={field.value} onChangeText={field.setter} placeholder="••••••••" placeholderTextColor={colors.gray400} secureTextEntry />
              </View>
            ))}
            <TouchableOpacity style={[s.saveBtn, { marginTop: spacing.lg }, passwordSaving && s.btnDisabled]} onPress={handlePasswordChange} disabled={passwordSaving}>
              {passwordSaving ? <ActivityIndicator color={colors.white} size="small" /> : <Text style={s.saveBtnText}>Skift adgangskode</Text>}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingTop: 56, paddingBottom: spacing.xl, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center' },
  headerTitle: { fontSize: typography.sizes.xxxl, fontWeight: '800', color: colors.white, flex: 1 },
  adminBadge: { backgroundColor: colors.accent, paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.full },
  adminBadgeText: { color: colors.white, fontSize: typography.sizes.xs, fontWeight: '700' },
  body: { padding: spacing.lg, paddingBottom: 100 },
  profileCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start', ...shadows.md, marginBottom: spacing.lg },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { color: colors.white, fontSize: 24, fontWeight: '800' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: typography.sizes.lg, fontWeight: '700', color: colors.black },
  profileTagName: { fontSize: typography.sizes.sm, color: colors.primary, fontWeight: '600', fontStyle: 'italic', marginTop: 1 },
  profileEmail: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 2, marginBottom: spacing.sm },
  pillRow: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  tagPill: { backgroundColor: colors.primaryLight, paddingHorizontal: spacing.md, paddingVertical: 3, borderRadius: radius.full },
  tagPillGray: { backgroundColor: colors.gray100 },
  tagPillText: { color: colors.white, fontSize: typography.sizes.xs, fontWeight: '700' },
  tagPillGray2: { color: colors.gray500 },
  adminPill: { backgroundColor: '#EDE9FE', paddingHorizontal: spacing.md, paddingVertical: 3, borderRadius: radius.full },
  adminPillText: { color: '#5B21B6', fontSize: typography.sizes.xs, fontWeight: '700' },
  editBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  editBtnText: { fontSize: typography.sizes.sm, color: colors.gray600, fontWeight: '500' },
  editCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, ...shadows.md, marginBottom: spacing.lg },
  editTitle: { fontSize: typography.sizes.lg, fontWeight: '700', color: colors.black, marginBottom: spacing.lg },
  inputGroup: { marginBottom: spacing.lg },
  label: { fontSize: typography.sizes.sm, fontWeight: '500', color: colors.gray600, marginBottom: 6 },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, fontSize: typography.sizes.md, color: colors.black, backgroundColor: colors.gray50 },
  inputHint: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 4 },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: 4 },
  swatch: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  swatchSelected: { borderWidth: 3, borderColor: colors.black },
  swatchCheck: { color: colors.white, fontSize: 14, fontWeight: '800' },
  editBtnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  cancelEditBtn: { flex: 1, height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  cancelEditBtnText: { color: colors.gray600, fontSize: typography.sizes.md, fontWeight: '500' },
  saveBtn: { flex: 1, height: 48, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { color: colors.white, fontSize: typography.sizes.md, fontWeight: '700' },
  btnDisabled: { opacity: 0.5 },
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: colors.gray500, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: spacing.sm },
  statsGrid: { flexDirection: 'row', gap: spacing.sm },
  statBox: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', ...shadows.sm },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  assignRow: { flexDirection: 'row', gap: spacing.sm },
  menuCard: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden', ...shadows.sm },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: spacing.md },
  menuIcon: { fontSize: 20 },
  menuText: { fontSize: typography.sizes.md, color: colors.black, fontWeight: '500' },
  menuSub: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 2 },
  menuArrow: { fontSize: 22, color: colors.gray300 },
  adminHint: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: spacing.sm, lineHeight: 18 },
  adminOnlyBanner: { backgroundColor: '#EDE9FE', borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.lg },
  adminOnlyText: { color: '#5B21B6', fontSize: typography.sizes.xs, fontWeight: '700' },
  logoutBtn: { backgroundColor: colors.errorLight, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', marginBottom: spacing.lg },
  logoutText: { color: colors.error, fontSize: typography.sizes.md, fontWeight: '700' },
  version: { textAlign: 'center', fontSize: typography.sizes.xs, color: colors.gray300 },
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.xl, paddingTop: 24, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  modalTitle: { fontSize: typography.sizes.xl, fontWeight: '700', color: colors.black },
  modalClose: { fontSize: typography.sizes.md, color: colors.primary, fontWeight: '600' },
  modalBody: { padding: spacing.xl },
});
