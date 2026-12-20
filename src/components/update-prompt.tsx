import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useSnackbar } from './snackbar';

/**
 * Delivers over-the-air updates without a reinstall. The app checks when it opens and
 * whenever it comes back to the foreground; once a new version has downloaded, a
 * snackbar offers to restart into it. Otherwise it applies on the next cold start.
 */
export function UpdatePrompt() {
  const snack = useSnackbar();
  const { isUpdatePending } = Updates.useUpdates();
  const offered = useRef(false);

  useEffect(() => {
    if (!Updates.isEnabled) return;
    const check = async () => {
      try {
        const { isAvailable } = await Updates.checkForUpdateAsync();
        if (isAvailable) await Updates.fetchUpdateAsync();
      } catch {
        // Offline or the update server is unreachable: try again next time.
      }
    };
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!isUpdatePending || offered.current) return;
    offered.current = true;
    snack('A new version of Get Paid is ready', {
      label: 'Restart',
      onPress: () => void Updates.reloadAsync(),
    });
  }, [isUpdatePending, snack]);

  return null;
}
