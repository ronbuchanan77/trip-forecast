/* global jest */
// expo-router's test helpers load Reanimated's own mock, which throws in Reanimated 4.7.1
// ("setCSSEventHandler is not available"). The app only meets Reanimated through the gesture
// library, with its Reanimated support switched off, so this much is enough.
jest.mock('react-native-reanimated/mock', () => ({
  __esModule: true,
  default: { createAnimatedComponent: (component) => component },
  isSharedValue: () => false,
}));

// Phone features that do not exist outside a phone.
jest.mock('expo-network', () => ({ useNetworkState: jest.fn(() => ({ isConnected: true })) }));
