import { Platform } from 'react-native';
import Config from 'react-native-config';

type Env = 'dev' | 'staging' | 'prod';

// Dev has no backend deployed — it talks to whatever server you're running
// locally, so .env.dev intentionally leaves API_URL blank.
const LOCAL_API_URL = `http://${Platform.OS === 'android' ? '10.0.2.2' : 'localhost'}:4000`;

// Remote config URL - change this to switch config source without release
const REMOTE_CONFIG_URL = 'https://splitkaro-static.jatin-gehlot18.workers.dev/config/root_config.json';

function assertEnv(value: string | undefined): Env {
  const normalized = value?.trim().toLowerCase();
  if (normalized === 'dev' || normalized === 'staging' || normalized === 'prod') return normalized;
  throw new Error(`Invalid or missing ENV (got "${value}"). Run with ENVFILE=.env.dev|.env.staging|.env.prod.`);
}

const env = assertEnv(Config.ENV);

if (env !== 'dev' && !Config.API_URL) {
  throw new Error(`API_URL is missing from .env.${env} — refusing to start against an unset backend.`);
}

// Build-time/default API URL
const buildTimeApiUrl = Config.API_URL || LOCAL_API_URL;

export const AppConfig = {
  env,
  apiUrl: buildTimeApiUrl,
  enableLogs: Config.ENABLE_LOGS === 'true',
  // Not yet set for staging/prod — see .env.dev. Google sign-in is disabled
  // wherever this is unset (src/auth/googleAuth.ts).
  googleClientId: Config.GOOGLE_CLIENT_ID || undefined,
};

/** Initialize app config by fetching remote config if available. */
export async function initAppConfig(): Promise<void> {
  if (env === 'dev') return; // Skip remote config for dev local testing

  try {
    const res = await fetch(REMOTE_CONFIG_URL);
    if (res.ok) {
      const { apiUrl } = (await res.json()) as { apiUrl?: string };
      if (apiUrl) {
        AppConfig.apiUrl = apiUrl;
      }
    }
  } catch {
    // Network error or invalid config — fall back to build-time value
  }
}
