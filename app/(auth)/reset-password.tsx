import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { updatePassword } = useAuthStore();

  const [ready, setReady] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Parse the access_token and refresh_token from the deep link hash fragment
    Linking.getInitialURL().then(async (url) => {
      if (!url) {
        setSessionError('Invalid or expired reset link.');
        return;
      }

      const hash = url.includes('#') ? url.split('#')[1] : '';
      const params = Object.fromEntries(new URLSearchParams(hash));

      if (!params.access_token || !params.refresh_token || params.type !== 'recovery') {
        setSessionError('Invalid or expired reset link.');
        return;
      }

      const { error } = await supabase.auth.setSession({
        access_token: params.access_token,
        refresh_token: params.refresh_token,
      });

      if (error) {
        setSessionError(error.message);
      } else {
        setReady(true);
      }
    });
  }, []);

  const handleSubmit = async () => {
    if (!password) {
      setError('Please enter a new password');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }

    setError('');
    setLoading(true);
    const { error: updateError } = await updatePassword(password);
    setLoading(false);

    if (updateError) {
      setError(updateError);
    } else {
      setDone(true);
    }
  };

  if (sessionError) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.title}>Link Expired</Text>
        <Text style={styles.subtitle}>{sessionError}</Text>
        <Button title="Back to Sign In" onPress={() => router.replace('/(auth)/login')} />
      </View>
    );
  }

  if (done) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.title}>Password Updated</Text>
        <Text style={styles.subtitle}>Your password has been reset successfully.</Text>
        <Button title="Sign In" onPress={() => router.replace('/(auth)/login')} />
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.subtitle}>Verifying reset link…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>New Password</Text>
          <Text style={styles.subtitle}>Choose a strong password for your account</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="New Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            textContentType="newPassword"
            placeholder="At least 6 characters"
          />
          <Input
            label="Confirm Password"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            textContentType="newPassword"
            placeholder="Repeat your password"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button title="Update Password" onPress={handleSubmit} loading={loading} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    ...Typography.h2,
    color: Colors.text,
    marginBottom: 8,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    marginBottom: 32,
  },
  error: {
    ...Typography.bodySmall,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
});
