import Config from 'react-native-config';

export type AppEnv = 'development' | 'staging' | 'production';

function required(key: string): string {
  const value = Config[key];
  if (!value) {
    throw new Error(`Missing env variable: ${key}. Check your .env.* file.`);
  }
  return value;
}

export const env = {
  APP_ENV: (Config.APP_ENV ?? 'development') as AppEnv,
  API_URL: required('API_URL'),
  API_TIMEOUT: Number(Config.API_TIMEOUT ?? 20000),
  /** IST mobile APIs: {IST_API_URL}/V1/<module>.php?type=<api> */
  IST_API_URL: required('IST_API_URL'),
  /** WordPress REST API (login with LMS credentials): {WP_API_URL}/login */
  WP_API_URL: required('WP_API_URL'),
  /** IST LMS web app: Fees, Change password, Help, lessons open here */
  LMS_URL: Config.LMS_URL ?? 'https://tlms.intellipaat.com',
  /** IST web app (Quest on the web): problems are solved here, not on the phone */
  WEB_APP_URL: Config.WEB_APP_URL ?? 'https://tlms.intellipaat.com/ist',
} as const;
