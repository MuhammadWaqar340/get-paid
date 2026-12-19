import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond/600SemiBold';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { NotificationResponder } from '@/components/notification-responder';
import { SnackbarProvider } from '@/components/snackbar';
import { DB_NAME, migrate } from '@/data/db';
import { StoreProvider, useStore } from '@/data/store';
import { AppThemeProvider, useTheme } from '@/hooks/use-theme';
import { configureNotifications } from '@/notifications/scheduler';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    CormorantGaramond_600SemiBold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  useEffect(() => {
    configureNotifications().catch(() => {});
  }, []);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SQLiteProvider databaseName={DB_NAME} onInit={migrate}>
          <StoreProvider>
            <ThemedApp />
          </StoreProvider>
        </SQLiteProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function ThemedApp() {
  const { settings, ready } = useStore();
  return (
    <AppThemeProvider pref={settings.theme}>
      <SnackbarProvider>
        <AppStack ready={ready} />
      </SnackbarProvider>
    </AppThemeProvider>
  );
}

function AppStack({ ready }: { ready: boolean }) {
  const { c, name } = useTheme();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.canvas).catch(() => {});
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [c.canvas, ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      <NotificationResponder />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.canvas }, animation: 'fade_from_bottom' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
        <Stack.Screen name="setup" />
        <Stack.Screen name="add" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="pro" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}
