import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.akashrakshak.game',
  appName: 'Akash Rakshak',
  webDir: 'dist',
  android: {
    backgroundColor: '#080810',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#080810',
    },
  },
};

export default config;
