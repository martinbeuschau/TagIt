import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { resetPassword } from '../services/authService';
import { colors, typography, spacing, radius } from '../theme';

type Props = { navigation: NativeStackNavigationProp<any> };

export default function ForgotPasswordScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleReset() {
    if (!email) { Alert.alert('Indtast din e-mail'); return; }
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (e: any) {
      Alert.alert('Fejl', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.inner}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Tilbage</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Glemt adgangskode?</Text>
        <Text style={styles.subtitle}>Vi sender dig et link til at nulstille din adgangskode.</Text>

        {sent ? (
          <View style={styles.successCard}>
            <Text style={styles.successIcon}>✓</Text>
            <Text style={styles.successTitle}>E-mail sendt!</Text>
            <Text style={styles.successText}>Tjek din indbakke på {email} og følg linket.</Text>
            <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Login')}>
              <Text style={styles.btnText}>Tilbage til login</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>E-mail</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="din@email.dk"
                placeholderTextColor={colors.gray400}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleReset} disabled={loading}>
              {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>Send nulstillingslink</Text>}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { flex: 1, padding: spacing.xl, paddingTop: 60 },
  backBtn: { marginBottom: spacing.xxl },
  backText: { color: colors.primary, fontSize: typography.sizes.md, fontWeight: '600' },
  title: { fontSize: typography.sizes.xxxl, fontWeight: '800', color: colors.primary, marginBottom: spacing.sm },
  subtitle: { fontSize: typography.sizes.md, color: colors.gray500, marginBottom: spacing.xxl, lineHeight: 22 },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 4 },
  inputGroup: { marginBottom: spacing.lg },
  label: { fontSize: typography.sizes.sm, fontWeight: '500', color: colors.gray600, marginBottom: 6 },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, fontSize: typography.sizes.md, color: colors.black, backgroundColor: colors.gray50 },
  btn: { backgroundColor: colors.primary, height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: colors.white, fontSize: typography.sizes.md, fontWeight: '700' },
  successCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xxl, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 4 },
  successIcon: { fontSize: 40, marginBottom: spacing.lg },
  successTitle: { fontSize: typography.sizes.xl, fontWeight: '700', color: colors.primary, marginBottom: spacing.sm },
  successText: { fontSize: typography.sizes.md, color: colors.gray500, textAlign: 'center', marginBottom: spacing.xl, lineHeight: 22 },
});
