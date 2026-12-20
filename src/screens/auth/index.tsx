/**
 * Account screens: sign in, create account, forgot password, the email-link callback
 * and choosing a new password. Same flow as DoseDuck (Supabase email + password with
 * email confirmation, PKCE links), in Get Paid's design.
 */
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { AppBar, Screen } from '@/components/layout';
import { TextField } from '@/components/fields';
import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';
import { radius, space } from '@/theme';

const MIN_PASSWORD = 8;

function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text variant="body" color="overdue" accessibilityLiveRegion="polite" accessibilityRole="alert">
      {message}
    </Text>
  );
}

function Mark() {
  const { name } = useTheme();
  return (
    <Image
      source={
        name === 'dark'
          ? require('../../../assets/images/splash-icon-dark.png')
          : require('../../../assets/images/splash-icon.png')
      }
      style={styles.mark}
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}

/** A calm card for "check your email" moments. */
function Notice({ title, children }: { title: string; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={[styles.notice, { backgroundColor: c.accentSoft, borderColor: c.line }]}>
      <Icon name="email" color={c.onAccentSoft} />
      <View style={styles.flex}>
        <Text variant="title" color="onAccentSoft">
          {title}
        </Text>
        <Text variant="body" color="onAccentSoft">
          {children}
        </Text>
      </View>
    </View>
  );
}

const friendly = (message: string) => {
  const m = message.toLowerCase();
  if (m.includes('not confirmed')) return 'Please confirm your email first. Check your inbox for the link from Get Paid.';
  if (m.includes('invalid login')) return 'That email and password don’t match. Try again, or reset your password.';
  if (m.includes('network') || m.includes('fetch')) return 'Couldn’t reach Get Paid. Check your connection and try again.';
  return message;
};

export function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    if (!email.trim() || !password) return setError('Enter your email and password.');
    setLoading(true);
    const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (e) setError(friendly(e.message));
    // On success the root layout switches to the app.
  }

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        <Mark />
        <Text variant="display" style={styles.center} accessibilityRole="header">
          Get Paid
        </Text>
        <Text variant="bodyLg" color="inkMuted" style={styles.center}>
          Chase late payments kindly, firmly, and on time.
        </Text>
      </View>
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder="you@example.com"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        placeholder="Your password"
        onSubmitEditing={onSubmit}
      />
      <ErrorText message={error} />
      <Button label="Sign in" onPress={onSubmit} loading={loading} />
      <Button label="Forgot your password?" variant="ghost" onPress={() => router.push('/forgot-password')} />
      <View style={styles.footer}>
        <Text variant="caption" color="inkMuted">
          New here?
        </Text>
        <Button label="Create an account" variant="outline" onPress={() => router.push('/sign-up')} />
      </View>
    </Screen>
  );
}

export function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    if (!email.trim()) return setError('Enter your email.');
    if (password.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters for your password.`);
    setLoading(true);
    const { data, error: e } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { display_name: name.trim() || null },
        emailRedirectTo: Linking.createURL('auth-callback'),
      },
    });
    setLoading(false);
    if (e) return setError(friendly(e.message));
    // With email confirmation on, there's no session until the link is opened.
    if (!data.session) setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <Screen header={<AppBar />} contentStyle={styles.content}>
        <Text variant="titleLg" accessibilityRole="header">
          Check your email
        </Text>
        <Notice title="One more step">
          We sent a confirmation link to {sentTo}. Open it on this phone to finish creating your account.
        </Notice>
        <Button label="Back to sign in" variant="outline" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen header={<AppBar />} contentStyle={styles.content}>
      <View style={styles.intro}>
        <Text variant="titleLg" accessibilityRole="header">
          Create your account
        </Text>
        <Text variant="body" color="inkMuted">
          Your clients and payments are saved to your account, private to you, on any phone you sign in to.
        </Text>
      </View>
      <TextField label="Your name (optional)" value={name} onChangeText={setName} autoComplete="name" placeholder="Alex" />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder="you@example.com"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        helper={`At least ${MIN_PASSWORD} characters`}
        onSubmitEditing={onSubmit}
      />
      <ErrorText message={error} />
      <Button label="Create account" onPress={onSubmit} loading={loading} />
    </Screen>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit() {
    setError(null);
    if (!email.trim()) return setError('Enter your email.');
    setLoading(true);
    const { error: e } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: Linking.createURL('auth-callback', { queryParams: { next: 'update-password' } }),
    });
    setLoading(false);
    if (e) return setError(friendly(e.message));
    setSent(true);
  }

  return (
    <Screen header={<AppBar />} contentStyle={styles.content}>
      <Text variant="titleLg" accessibilityRole="header">
        Reset password
      </Text>
      {sent ? (
        <Notice title="Check your email">
          If an account exists for {email.trim()}, a reset link is on its way. Open it on this phone.
        </Notice>
      ) : (
        <>
          <Text variant="body" color="inkMuted">
            We’ll email you a link to choose a new password.
          </Text>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            onSubmitEditing={onSubmit}
          />
          <ErrorText message={error} />
          <Button label="Send reset link" onPress={onSubmit} loading={loading} />
        </>
      )}
    </Screen>
  );
}

/**
 * Opened from the links in Supabase emails (confirm sign-up, reset password).
 * The link carries a one-time `code` that is swapped for a session (PKCE flow).
 */
export function AuthCallback() {
  const { code, next, error_description } = useLocalSearchParams<{
    code?: string;
    next?: string;
    error_description?: string;
  }>();
  const { c } = useTheme();
  const [exchangeError, setError] = useState<string | null>(null);
  const error = exchangeError ?? error_description ?? (code ? null : 'This link is missing its sign-in code.');

  useEffect(() => {
    if (!code) return;
    supabase.auth.exchangeCodeForSession(code).then(({ error: e }) => {
      if (e) return setError(e.message);
      router.replace(next === 'update-password' ? '/update-password' : '/');
    });
  }, [code, next]);

  return (
    <View style={[styles.callback, { backgroundColor: c.canvas }]}>
      {error ? (
        <>
          <Mark />
          <Text variant="titleLg" style={styles.center}>
            That link didn’t work
          </Text>
          <Text variant="body" color="inkMuted" style={styles.center}>
            {error}
          </Text>
          <Button label="Back to sign in" onPress={() => router.replace('/sign-in')} />
        </>
      ) : (
        <ActivityIndicator size="large" color={c.accent} />
      )}
    </View>
  );
}

export function UpdatePassword() {
  const { c } = useTheme();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    if (password.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters.`);
    setLoading(true);
    const { error: e } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (e) return setError(friendly(e.message));
    // From Settings: go back there. From a reset link: open the app.
    if (router.canGoBack()) {
      router.back();
      Alert.alert('Password changed', 'Use your new password next time you sign in.');
    } else {
      router.replace('/');
    }
  }

  return (
    <Screen header={<AppBar title="Password" />} contentStyle={styles.content}>
      <Text variant="titleLg" accessibilityRole="header">
        Choose a new password
      </Text>
      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        helper={`At least ${MIN_PASSWORD} characters`}
        onSubmitEditing={onSubmit}
      />
      <ErrorText message={error} />
      <Button label="Save password" icon={<Icon name="lock" size={20} color={c.onPrimary} />} onPress={onSubmit} loading={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  center: { textAlign: 'center' },
  content: { gap: space[4] },
  hero: { alignItems: 'center', gap: space[2], marginTop: space[8], marginBottom: space[4] },
  mark: { width: 96, height: 96 },
  intro: { gap: space[2], marginBottom: space[2] },
  footer: { gap: space[2], marginTop: space[4], alignItems: 'stretch' },
  notice: { flexDirection: 'row', gap: space[3], padding: space[4], borderRadius: radius.lg, borderWidth: 1 },
  callback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[8], gap: space[4] },
});
