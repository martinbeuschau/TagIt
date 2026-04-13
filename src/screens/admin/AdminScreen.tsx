import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, TextInput, ActivityIndicator, Modal,
} from 'react-native';
import {
  collection, getDocs, doc, updateDoc, deleteDoc,
  orderBy, query, where, writeBatch, serverTimestamp, setDoc,
} from 'firebase/firestore';
import { db } from '../../services/firebase';
import { registerUser } from '../../services/authService';
import { colors, typography, spacing, radius, shadows } from '../../theme';

type AdminTab = 'brugere' | 'frigiv';

export default function AdminScreen({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<AdminTab>('brugere');
  const [users, setUsers] = useState<any[]>([]);
  const [freeTags, setFreeTags] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddUser, setShowAddUser] = useState(false);

  // Ny bruger felter
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'user' | 'admin'>('user');
  const [adding, setAdding] = useState(false);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'users'), orderBy('currentTagNumber')));
      const allUsers = snap.docs.map(d => d.data());
      setUsers(allUsers);

      // Find ledige bag tags
      const usedTags = allUsers
        .filter(u => u.currentTagNumber != null)
        .map(u => u.currentTagNumber as number);
      const maxTag = allUsers.length + 5;
      const free = Array.from({ length: maxTag }, (_, i) => i + 1)
        .filter(n => !usedTags.includes(n));
      setFreeTags(free);
    } catch (e: any) {
      Alert.alert('Fejl', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddUser() {
    if (!newName.trim() || !newEmail.trim() || !newPassword.trim()) {
      Alert.alert('Udfyld alle felter');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Adgangskoden skal være mindst 6 tegn');
      return;
    }
    setAdding(true);
    try {
      // Næste ledige tag-nummer = antal aktive brugere + 1
      const activeTags = users
        .filter(u => u.currentTagNumber != null)
        .map(u => u.currentTagNumber as number)
        .sort((a, b) => a - b);
      const nextTag = activeTags.length > 0 ? Math.max(...activeTags) + 1 : 1;

      // Opret Firebase Auth bruger
      const firebaseUser = await registerUser(newEmail.trim(), newPassword, newName.trim());

      // Sæt rolle og tag
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        role: newRole,
        currentTagNumber: nextTag,
        updatedAt: serverTimestamp(),
      });

      // Registrer bag tag
      await setDoc(doc(db, 'bagtags', String(nextTag)), {
        number: nextTag,
        currentOwnerId: firebaseUser.uid,
        currentOwnerName: newName.trim(),
        assignedAt: serverTimestamp(),
      });

      Alert.alert(
        'Bruger oprettet ✓',
        `${newName.trim()} er oprettet med bag tag #${nextTag}\nLogin: ${newEmail.trim()}\nKode: ${newPassword}`
      );
      setNewName(''); setNewEmail(''); setNewPassword(''); setNewRole('user');
      setShowAddUser(false);
      loadData();
    } catch (e: any) {
      if (e.code === 'auth/email-already-in-use') {
        Alert.alert('E-mail bruges allerede', 'Vælg en anden e-mail adresse.');
      } else {
        Alert.alert('Fejl', e.message);
      }
    } finally {
      setAdding(false);
    }
  }

  async function handleReleaseTag(user: any) {
    Alert.alert(
      `Frigiv bag tag #${user.currentTagNumber}`,
      `${user.displayName} forlader systemet.\n\nBag tag #${user.currentTagNumber} frigives og kan tildeles en ny spiller.`,
      [
        { text: 'Annuller', style: 'cancel' },
        {
          text: 'Frigiv tag',
          style: 'destructive',
          onPress: async () => {
            try {
              const batch = writeBatch(db);
              // Fjern tag fra bruger
              batch.update(doc(db, 'users', user.id), {
                currentTagNumber: null,
                updatedAt: serverTimestamp(),
              });
              // Slet bag tag dokument
              batch.delete(doc(db, 'bagtags', String(user.currentTagNumber)));
              await batch.commit();
              Alert.alert('Tag frigivet ✓', `Bag tag #${user.currentTagNumber} er nu ledigt.`);
              loadData();
            } catch (e: any) {
              Alert.alert('Fejl', e.message);
            }
          },
        },
      ]
    );
  }

  async function handleToggleRole(user: any) {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    const label = newRole === 'admin' ? 'gøre til admin' : 'fjerne admin-rettigheder fra';
    Alert.alert(
      'Skift rolle',
      `Vil du ${label} ${user.displayName}?`,
      [
        { text: 'Annuller', style: 'cancel' },
        {
          text: 'Skift',
          onPress: async () => {
            try {
              await updateDoc(doc(db, 'users', user.id), { role: newRole, updatedAt: serverTimestamp() });
              loadData();
            } catch (e: any) {
              Alert.alert('Fejl', e.message);
            }
          },
        },
      ]
    );
  }

  if (loading) return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={onClose}><Text style={s.closeBtn}>← Tilbage</Text></TouchableOpacity>
        <Text style={s.headerTitle}>Admin</Text>
      </View>
      <View style={s.centered}><ActivityIndicator size="large" color={colors.primary} /></View>
    </View>
  );

  const activeUsers = users.filter(u => u.currentTagNumber != null);
  const inactiveUsers = users.filter(u => u.currentTagNumber == null);

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity onPress={onClose}><Text style={s.closeBtn}>← Tilbage</Text></TouchableOpacity>
        <Text style={s.headerTitle}>Admin panel</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => setShowAddUser(true)}>
          <Text style={s.addBtnText}>+ Ny bruger</Text>
        </TouchableOpacity>
      </View>

      {/* Tab bar */}
      <View style={s.tabBar}>
        {(['brugere', 'frigiv'] as AdminTab[]).map(t => (
          <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabActive]} onPress={() => setTab(t)}>
            <Text style={[s.tabText, tab === t && s.tabTextActive]}>
              {t === 'brugere' ? `Brugere (${users.length})` : `Frigiv tag (${inactiveUsers.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.body}>

        {/* ── Brugere tab ── */}
        {tab === 'brugere' && (
          <>
            <Text style={s.sectionTitle}>Aktive spillere ({activeUsers.length})</Text>
            {activeUsers.map(user => (
              <View key={user.id} style={s.userCard}>
                <View style={[s.avatar, { backgroundColor: user.avatarColor ?? colors.primary }]}>
                  <Text style={s.avatarText}>{user.initials ?? '?'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={s.userNameRow}>
                    <Text style={s.userName}>{user.displayName}</Text>
                    {user.role === 'admin' && (
                      <View style={s.adminBadge}><Text style={s.adminBadgeText}>Admin</Text></View>
                    )}
                  </View>
                  <Text style={s.userMeta}>{user.email}</Text>
                  <Text style={s.userMeta}>Bag tag #{user.currentTagNumber} · {user.roundsPlayed ?? 0} runder</Text>
                </View>
                <View style={s.userActions}>
                  <TouchableOpacity style={s.actionBtn} onPress={() => handleToggleRole(user)}>
                    <Text style={s.actionBtnText}>{user.role === 'admin' ? '👤' : '⚙'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.actionBtn, s.actionBtnDanger]} onPress={() => handleReleaseTag(user)}>
                    <Text style={s.actionBtnText}>🚪</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {inactiveUsers.length > 0 && (
              <>
                <Text style={[s.sectionTitle, { marginTop: spacing.lg }]}>Uden bag tag ({inactiveUsers.length})</Text>
                {inactiveUsers.map(user => (
                  <View key={user.id} style={[s.userCard, s.userCardInactive]}>
                    <View style={[s.avatar, { backgroundColor: user.avatarColor ?? colors.gray400 }]}>
                      <Text style={s.avatarText}>{user.initials ?? '?'}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.userName}>{user.displayName}</Text>
                      <Text style={s.userMeta}>{user.email}</Text>
                    </View>
                    <TouchableOpacity style={s.actionBtn} onPress={() => handleToggleRole(user)}>
                      <Text style={s.actionBtnText}>{user.role === 'admin' ? '👤' : '⚙'}</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            )}
          </>
        )}

        {/* ── Frigiv tag tab ── */}
        {tab === 'frigiv' && (
          <>
            <View style={s.infoCard}>
              <Text style={s.infoTitle}>Sådan fungerer det</Text>
              <Text style={s.infoText}>
                Når en spiller forlader systemet frigives deres bag tag. Det kan derefter tildeles en ny spiller automatisk ved oprettelse.
              </Text>
              <Text style={s.infoText}>
                🚪 Tryk "Frigiv tag" på en bruger under Brugere-fanen.
              </Text>
              <Text style={s.infoText}>
                Nye brugere får automatisk det næste ledige tag-nummer.
              </Text>
            </View>

            <Text style={s.sectionTitle}>Ledige tag-numre</Text>
            {freeTags.length === 0 ? (
              <Text style={s.emptyText}>Ingen ledige tag-numre — alle er i brug</Text>
            ) : (
              <View style={s.tagGrid}>
                {freeTags.slice(0, 20).map(n => (
                  <View key={n} style={s.freeTagBadge}>
                    <Text style={s.freeTagText}>#{n}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* ── Tilføj bruger modal ── */}
      <Modal visible={showAddUser} animationType="slide" presentationStyle="pageSheet">
        <View style={s.modal}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>Opret ny bruger</Text>
            <TouchableOpacity onPress={() => setShowAddUser(false)}>
              <Text style={s.modalClose}>Annuller</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={s.modalBody}>
            <View style={s.infoCard}>
              <Text style={s.infoText}>
                Brugeren får automatisk bag tag #{users.filter(u => u.currentTagNumber != null).length + 1} (næste ledige nummer).
              </Text>
            </View>

            {[
              { label: 'Fulde navn', value: newName, setter: setNewName, placeholder: 'Thomas Holm', secure: false, keyboard: 'default' as const },
              { label: 'E-mail', value: newEmail, setter: setNewEmail, placeholder: 'thomas@email.dk', secure: false, keyboard: 'email-address' as const },
              { label: 'Adgangskode', value: newPassword, setter: setNewPassword, placeholder: 'Min. 6 tegn', secure: true, keyboard: 'default' as const },
            ].map(field => (
              <View key={field.label} style={s.inputGroup}>
                <Text style={s.label}>{field.label}</Text>
                <TextInput
                  style={s.input}
                  value={field.value}
                  onChangeText={field.setter}
                  placeholder={field.placeholder}
                  placeholderTextColor={colors.gray400}
                  secureTextEntry={field.secure}
                  keyboardType={field.keyboard}
                  autoCapitalize={field.keyboard === 'email-address' ? 'none' : 'words'}
                  autoCorrect={false}
                />
              </View>
            ))}

            <View style={s.inputGroup}>
              <Text style={s.label}>Rolle</Text>
              <View style={s.roleToggle}>
                {(['user', 'admin'] as const).map(r => (
                  <TouchableOpacity
                    key={r}
                    style={[s.roleBtn, newRole === r && s.roleBtnActive]}
                    onPress={() => setNewRole(r)}
                  >
                    <Text style={[s.roleBtnText, newRole === r && s.roleBtnTextActive]}>
                      {r === 'user' ? '👤 Bruger' : '⚙ Admin'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[s.saveBtn, adding && s.btnDisabled]}
              onPress={handleAddUser}
              disabled={adding}
            >
              {adding
                ? <ActivityIndicator color={colors.white} />
                : <Text style={s.saveBtnText}>Opret bruger</Text>}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: colors.primary, paddingTop: 56, paddingBottom: spacing.lg, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  closeBtn: { color: colors.accentLight, fontSize: typography.sizes.md, fontWeight: '600' },
  headerTitle: { flex: 1, fontSize: typography.sizes.xl, fontWeight: '800', color: colors.white, textAlign: 'center' },
  addBtn: { backgroundColor: colors.accent, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.full },
  addBtnText: { color: colors.white, fontSize: typography.sizes.sm, fontWeight: '700' },
  tabBar: { flexDirection: 'row', backgroundColor: colors.surface, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  tab: { flex: 1, paddingVertical: spacing.md, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  tabText: { fontSize: typography.sizes.sm, color: colors.gray400, fontWeight: '500' },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  body: { padding: spacing.lg, paddingBottom: 60 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: colors.gray500, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: spacing.sm },
  userCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.md, ...shadows.sm },
  userCardInactive: { opacity: 0.6 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  userNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  userName: { fontSize: typography.sizes.md, fontWeight: '600', color: colors.black },
  adminBadge: { backgroundColor: '#EDE9FE', paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.full },
  adminBadgeText: { color: '#5B21B6', fontSize: 10, fontWeight: '700' },
  userMeta: { fontSize: typography.sizes.xs, color: colors.gray400, marginTop: 2 },
  userActions: { flexDirection: 'row', gap: spacing.xs },
  actionBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center' },
  actionBtnDanger: { backgroundColor: colors.errorLight },
  actionBtnText: { fontSize: 16 },
  infoCard: { backgroundColor: colors.infoLight ?? '#DBEAFE', borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg, gap: spacing.sm },
  infoTitle: { fontSize: typography.sizes.md, fontWeight: '700', color: colors.info ?? '#1D4ED8' },
  infoText: { fontSize: typography.sizes.sm, color: colors.info ?? '#1D4ED8', lineHeight: 20 },
  tagGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  freeTagBadge: { backgroundColor: colors.successLight, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.full },
  freeTagText: { color: colors.success, fontSize: typography.sizes.sm, fontWeight: '700' },
  emptyText: { color: colors.gray400, fontSize: typography.sizes.md, textAlign: 'center', marginTop: spacing.xl },
  inputGroup: { marginBottom: spacing.lg },
  label: { fontSize: typography.sizes.sm, fontWeight: '500', color: colors.gray600, marginBottom: 6 },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, fontSize: typography.sizes.md, color: colors.black, backgroundColor: colors.gray50 },
  roleToggle: { flexDirection: 'row', gap: spacing.sm },
  roleBtn: { flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  roleBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  roleBtnText: { fontSize: typography.sizes.sm, color: colors.gray600, fontWeight: '500' },
  roleBtnTextActive: { color: colors.white, fontWeight: '700' },
  saveBtn: { backgroundColor: colors.primary, height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  saveBtnText: { color: colors.white, fontSize: typography.sizes.md, fontWeight: '700' },
  btnDisabled: { opacity: 0.5 },
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.xl, paddingTop: 24, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  modalTitle: { fontSize: typography.sizes.xl, fontWeight: '700', color: colors.black },
  modalClose: { fontSize: typography.sizes.md, color: colors.primary, fontWeight: '600' },
  modalBody: { padding: spacing.xl },
});
