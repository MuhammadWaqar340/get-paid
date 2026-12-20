/* Jest stand-in for the gesture handler's Reanimated swipeable: renders its children. */
const React = require('react');
const { View } = require('react-native');

module.exports = {
  __esModule: true,
  default: ({ children }) => React.createElement(View, null, children),
  SwipeDirection: { LEFT: 'left', RIGHT: 'right' },
};
