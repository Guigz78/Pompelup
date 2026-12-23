// Complète app.json (qui reste la base) avec ce qui dépend de l'ordinateur ou de l'environnement.
// - Google Cast : l'identifiant du récepteur Pompelup se règle dans EXPO_PUBLIC_CAST_APP_ID (eas.json / .env) ;
//   sans lui, on garde le récepteur par défaut de Google et le bouton propose AirPlay / l'adresse.
//   La recherche de télés ne démarre que quand on touche « Sur la télé » : pas de demande d'accès au réseau à l'ouverture.
// - Signature : « npm run xcode » retrouve l'équipe Apple déjà choisie (APPLE_TEAM_ID).
module.exports = ({ config }) => ({
  ...config,
  ios: { ...config.ios, ...(process.env.APPLE_TEAM_ID ? { appleTeamId: process.env.APPLE_TEAM_ID } : {}) },
  plugins: [
    ...(config.plugins || []),
    ['react-native-google-cast', {
      receiverAppId: process.env.EXPO_PUBLIC_CAST_APP_ID || 'CC1AD845',
      iosDisableDiscoveryAutostart: true,
      expandedController: false,
    }],
  ],
});
