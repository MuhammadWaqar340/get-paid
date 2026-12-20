import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond/600SemiBold';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { useFonts } from 'expo-font';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppMessage } from '@/components/app-message';
import { NotificationResponder } from '@/components/notification-responder';
import { UpdatePrompt } from '@/components/update-prompt';
import { SnackbarProvider, useSnackbar } from '@/components/snackbar';
import { AuthProvider, useAuth } from '@/data/auth';
import { onStoreError, StoreProvider, useStore } from '@/data/store';
import { AppThemeProvider, useTheme } from '@/hooks/use-theme';
import { configureNotifications } from '@/notifications/scheduler';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    CormorantGaramond_600SemiBold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  useEffect(() => {
    configureNotifications().catch(() => {});
  }, []);

  // If the fonts fail to load, carry on with system fonts rather than stay on a blank screen.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <AccountData />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Waits for the saved session, then loads that account's data (none when signed out). */
function AccountData() {
  const { session, isLoading } = useAuth();
  if (isLoading) return null; // the splash screen stays up
  const userId = session?.user.id ?? null;
  return (
    <StoreProvider key={userId ?? 'signed-out'} userId={userId}>
      <ThemedApp signedIn={userId != null} />
    </StoreProvider>
  );
}

function ThemedApp({ signedIn }: { signedIn: boolean }) {
  const { settings, ready, loadError, retryLoad } = useStore();
  if (loadError) {
    return (
      <AppMessage
        title="Get Paid couldn't load your data"
        detail={`Check your connection and try again. Your data is safe in your account.\n\n${loadError}`}
        actionLabel="Try again"
        onAction={retryLoad}
      />
    );
  }
  return (
    <AppThemeProvider pref={settings.theme}>
      <SnackbarProvider>
        <StoreErrors />
        <AppStack ready={ready} signedIn={signedIn} />
      </SnackbarProvider>
    </AppThemeProvider>
  );
}

/** A write that fails (offline, a plan limit) shows its reason instead of failing silently. */
function StoreErrors() {
  const snack = useSnackbar();
  useEffect(() => onStoreError((message) => snack(message)), [snack]);
  return null;
}

function AppStack({ ready, signedIn }: { ready: boolean; signedIn: boolean }) {
  const { c, name } = useTheme();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.canvas).catch(() => {});
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [c.canvas, ready]);

  if (!ready) return <AppMessage busy delayMs={1500} title="Opening Get Paid" />;

  return (
    <>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      {signedIn && <NotificationResponder />}
      <UpdatePrompt />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.canvas }, animation: 'fade_from_bottom' }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
          <Stack.Screen name="setup" />
          <Stack.Screen name="add" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="pro" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="update-password" />
          <Stack.Screen name="client/[id]" />
          <Stack.Screen name="payment/[id]/index" />
          <Stack.Screen name="payment/[id]/ladder" />
          <Stack.Screen name="payment/[id]/send" />
          <Stack.Screen name="settings/account" />
          <Stack.Screen name="settings/messages" />
          <Stack.Screen name="settings/privacy" />
          <Stack.Screen name="settings/profile" />
          <Stack.Screen name="settings/reminders" />
          <Stack.Screen name="settings/templates" />
        </Stack.Protected>
        <Stack.Screen name="auth-callback" />
      </Stack>
    </>
  );
}

/** Shown in place of any screen that throws while rendering, instead of a blank screen. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <AppMessage
      title="Something went wrong on this screen"
      detail={`Your data is safe. Try again, or restart the app.\n\n${error.message}`}
      actionLabel="Try again"
      onAction={retry}
    />
  );
}
