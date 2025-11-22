import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.iptvplayer.app',
  appName: 'IPTV Player',
  webDir: 'dist',
  android: {
    minWebViewVersion: 70,
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: true
  },
  server: {
    cleartext: true,
    androidScheme: 'https'
  }
};

export default config;
