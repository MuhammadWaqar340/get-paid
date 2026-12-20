import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// The publishable key is safe to ship: Row Level Security limits every user to their own
// rows. The defaults keep over-the-air updates working when published without a .env file.
export const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://gdduvewrmjeifirjutar.supabase.co';
export const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_KEY || 'sb_publishable_UePMzZbKfPjDTBGYul6q-g_fugvkoHM';

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
    lock: processLock,
  },
});

// Only refresh the session while the app is in the foreground.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
