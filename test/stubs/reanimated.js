/*
 * Jest stand-in for react-native-reanimated. The real library needs native Worklets, and its
 * bundled mock throws on load in this version, so tests get plain views and no-op animations
 * for the few pieces the app uses. Wired up through moduleNameMapper in package.json.
 */
const { View, Text, ScrollView } = require('react-native');

const anim = new Proxy(function () {}, { get: () => anim, apply: () => anim });
const Animated = { View, Text, ScrollView, createAnimatedComponent: (c) => c, call: () => {} };

module.exports = {
  __esModule: true,
  default: Animated,
  ...Animated,
  FadeIn: anim,
  FadeOut: anim,
  FadeInDown: anim,
  FadeOutDown: anim,
  useReducedMotion: () => false,
  useSharedValue: (value) => ({ value }),
  useAnimatedStyle: () => ({}),
  withTiming: (v) => v,
  isSharedValue: (v) => typeof v === 'object' && v !== null && 'value' in v,
};
