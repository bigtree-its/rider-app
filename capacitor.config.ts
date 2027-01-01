import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'uk.co.ridio.rider',
  appName: 'RIDIO Rider',
  webDir: 'dist/ridio-rider/browser',
  server: {
    androidScheme: 'https'
  }
};

export default config;
