// The app ships for Android only. The web platform is added just for the local design
// preview (GETPAID_PREVIEW=1 npx expo export --platform web), to check screens in a browser.
module.exports = ({ config }) => ({
  ...config,
  platforms: process.env.GETPAID_PREVIEW ? ['android', 'web'] : ['android'],
});
