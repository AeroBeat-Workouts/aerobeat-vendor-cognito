// AeroBeat's approved TEST-only KidCoreProvider `declare` prop.
// This describes capabilities, not a permission grant or child UI rollout.
export const AEROBEAT_KAI_TEST_DECLARE = {
  permissions: [
    { name: 'multiplayer' }, // Existing asynchronous Friends; not live rooms.
    { name: 'in-game-purchases' },
    { name: 'custom-username' },
  ],
  privacyPolicyUrl: 'https://www.aerobeat-workouts.com/legal/privacy/',
  termsOfServiceUrl: 'https://www.aerobeat-workouts.com/legal/terms/',
  supportEmail: 'aerobeat.workouts@gmail.com',
  // Keep this aligned with the website's current app icon.
  iconUrl: 'https://www.aerobeat-workouts.com/icon-512.png',
};

// Publishable TEST key only. No server credential belongs in this module.
export const AEROBEAT_KAI_TEST_CORE_PROPS = {
  publishableKey: 'kgp_test_cu6y6vglppaaafejiq4esxaf6cmzzjd2idaqgaci74gb4n2feg3ocbuidyaw77a',
  baseUrl: 'https://kai-api.test.k-id.com/fapi/v1',
  declare: AEROBEAT_KAI_TEST_DECLARE,
};
