import Constants from 'expo-constants';
import { Image, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { useTheme } from '@/hooks/use-theme';
import { COMPANY_NAME, COMPANY_URL } from '@/lib/site';
import { space } from '@/theme';

const MARK = {
  light: require('../../assets/images/wackispace/wackispace-mark-light.png'),
  dark: require('../../assets/images/wackispace/wackispace-mark-dark.png'),
};

const COMPANY_HOST = COMPANY_URL.replace('https://', '');

/**
 * "Made by WackiSpace" with the company's mark, a wackispace.com link and the app version,
 * at the foot of Settings. The whole block opens the website.
 */
export function MadeBy() {
  const { name } = useTheme();
  const version = Constants.expoConfig?.version;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Made by ${COMPANY_NAME}. Opens ${COMPANY_HOST}`}
      onPress={() => Linking.openURL(COMPANY_URL).catch(() => {})}
      style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.6 }]}>
      <Image source={MARK[name]} style={styles.mark} accessible={false} />
      <View style={styles.text}>
        <Text variant="label">Made by {COMPANY_NAME}</Text>
        <Text variant="caption" color="accent" style={styles.link}>
          {COMPANY_HOST}
        </Text>
        {version ? (
          <Text variant="caption" color="inkSubtle">
            Get Paid {version}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space[2], paddingVertical: space[4], marginTop: space[2] },
  mark: { width: 44, height: 44 },
  text: { alignItems: 'center', gap: 2 },
  link: { textDecorationLine: 'underline' },
});
