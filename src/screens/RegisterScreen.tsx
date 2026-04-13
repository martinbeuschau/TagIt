import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { registerUser } from '../services/authService';
import { colors, typography, spacing, radius } from '../theme';

type Props = { navigation: NativeStackNavigationProp<any> };

export default function RegisterScreen({ navigation }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!name || !email || !password || !confirm) {
      Alert.alert('Udfyld alle felter');
      return;
    }
    if (password !== confirm) {
      Alert.alert('Adgangskoderne matcher ikke');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Adgangskoden skal være mindst 6 tegn');
      return;
    }
    setLoading(true);
    try {
      await registerUser(email.trim(), password, name.trim());
    } catch (e: any) {
      Alert.alert('Oprettelse fejlede', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← Tilbage</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Opret konto</Text>
          <Text style={styles.subtitle}>Bliv en del af TagIt</Text>
        </View>

        <View style={styles.card}>
          {[
            { label: 'Navn', value: name, setter: setName, placeholder: 'Fulde navn', secure: false, keyboard: 'default' as const },
            { label: 'E-mail', value: email, setter: setEmail, placeholder: 'din@email.dk', secure: false, keyboard: 'email-address' as const },
            { label: 'Adgangskode', value: password, setter: setPassword, placeholder: '••••••••', secure: true, keyboard: 'default' as const },
            { label: 'Bekræft adgangskode', value: confirm, setter: setConfirm, placeholder: '••••••••', secure: true, keyboard: 'default' as const },
          ].map((field) => (
            <View key={field.label} style={styles.inputGroup}>
              <Text style={styles.label}>{field.label}</Text>
              <TextInput
                style={styles.input}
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

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>Opret konto</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.loginRow}>
          <Text style={styles.loginText}>Har du allerede en konto? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginLink}>Log ind</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { flexGrow: 1, padding: spacing.xl, paddingTop: 60 },
  header: { marginBottom: spacing.xxl },
  backBtn: { marginBottom: spacing.xl },
  backText: { color: colors.primary, fontSize: typography.sizes.md, fontWeight: '600' },
  title: { fontSize: typography.sizes.xxxl, fontWeight: '800', color: colors.primary },
  subtitle: { fontSize: typography.sizes.md, color: colors.gray500, marginTop: 4 },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 4 },
  inputGroup: { marginBottom: spacing.lg },
  label: { fontSize: typography.sizes.sm, fontWeight: '500', color: colors.gray600, marginBottom: 6 },
  input: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, fontSize: typography.sizes.md, color: colors.black, backgroundColor: colors.gray50 },
  btn: { backgroundColor: colors.primary, height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: colors.white, fontSize: typography.sizes.md, fontWeight: '700' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xxl },
  loginText: { fontSize: typography.sizes.sm, color: colors.gray500 },
  loginLink: { fontSize: typography.sizes.sm, color: colors.primary, fontWeight: '700' },
});
