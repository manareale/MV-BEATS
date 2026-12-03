const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

let authToken = null;
let activeProfileId = null;

export function setAuthSession(token, profileId = null) {
  authToken = token;
  activeProfileId = profileId;
}

export function setActiveProfileId(profileId) {
  activeProfileId = profileId;
}

export function getSessionState() {
  return {
    token: authToken,
    profileId: activeProfileId,
  };
}

export async function apiRequest(path, options = {}) {
  const { requireProfile = false, headers, ...rest } = options;

  const requestHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (authToken) {
    requestHeaders.Authorization = `Bearer ${authToken}`;
  }

  if (requireProfile) {
    if (!activeProfileId) {
      throw new Error('Aucun profil actif sélectionné (X-Profile-Id manquant)');
    }
    requestHeaders['X-Profile-Id'] = String(activeProfileId);
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: requestHeaders,
  });

  if (response.status === 204) {
    return undefined;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data?.erreur || data?.message || `Erreur HTTP ${response.status}`;
    throw new Error(message);
  }

  return data;
}