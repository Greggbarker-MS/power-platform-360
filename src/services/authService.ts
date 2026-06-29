import { PublicClientApplication, InteractionRequiredAuthError } from '@azure/msal-browser';

// Azure AD app registration for local dev only.
// In production, the MAAF host handles auth and provides the token.
const msalConfig = {
  auth: {
    clientId: 'b3082850-378b-4edb-a7b8-776e48ef6f51',
    authority: 'https://login.microsoftonline.com/f88aa03b-beda-483f-9d3a-f253705c0f9f',
    redirectUri: window.location.origin,
  },
};

const scopes = [
  'https://api.bap.microsoft.com/.default',
];

let msalInstance: PublicClientApplication | null = null;

async function getMsalInstance(): Promise<PublicClientApplication> {
  if (!msalInstance) {
    msalInstance = new PublicClientApplication(msalConfig);
    await msalInstance.initialize();
  }
  return msalInstance;
}

/**
 * Returns a bearer token for calling Power Platform APIs.
 * In production MAAF context, the host provides this.
 * In local dev, we use MSAL interactive login.
 */
export async function getAccessToken(): Promise<string> {
  // Check if running inside MAAF host (token provided via SDK)
  // @ts-expect-error -- MAAF host injects this at runtime
  if (window.__MANAGED_APP_CONTEXT__?.accessToken) {
    // @ts-expect-error
    return window.__MANAGED_APP_CONTEXT__.accessToken as string;
  }

  // Local dev: use MSAL
  const pca = await getMsalInstance();
  const accounts = pca.getAllAccounts();

  if (accounts.length > 0) {
    try {
      const result = await pca.acquireTokenSilent({ scopes, account: accounts[0] });
      return result.accessToken;
    } catch (err) {
      if (err instanceof InteractionRequiredAuthError) {
        const result = await pca.acquireTokenPopup({ scopes });
        return result.accessToken;
      }
      throw err;
    }
  }

  // No cached account — trigger interactive login
  const result = await pca.acquireTokenPopup({ scopes });
  return result.accessToken;
}

/**
 * Ensures user is logged in. Call on app startup for local dev.
 * Returns true if running in MAAF host (no login needed) or login succeeded.
 */
export async function ensureLoggedIn(): Promise<boolean> {
  // @ts-expect-error
  if (window.__MANAGED_APP_CONTEXT__?.accessToken) {
    return true;
  }

  const pca = await getMsalInstance();

  // Handle redirect response (if returning from login redirect)
  await pca.handleRedirectPromise();

  const accounts = pca.getAllAccounts();
  if (accounts.length > 0) return true;

  // Trigger login popup
  try {
    await pca.loginPopup({ scopes });
    return true;
  } catch {
    return false;
  }
}

export function isLocalDev(): boolean {
  return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
}
