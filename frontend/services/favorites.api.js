const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

function buildHeaders(token, profileId) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (profileId != null) {
    headers['X-Profile-Id'] = String(profileId);
  }

  return headers;
}

export async function fetchFavorites({ token, profileId, lastSync } = {}) {
  const params = new URLSearchParams();
  if (lastSync) {
    params.set('lastSync', String(lastSync));
  }

  const query = params.toString();
  const url = `${BASE_URL}/favorites${query ? `?${query}` : ''}`;

  const res = await fetch(url, {
    headers: buildHeaders(token, profileId),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  return res.json();
}

export async function addFavoriteApi({ songId, token, profileId } = {}) {
  const res = await fetch(`${BASE_URL}/favorites`, {
    method: 'POST',
    headers: buildHeaders(token, profileId),
    body: JSON.stringify({ songId }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  return res.json();
}

export async function removeFavoriteApi({ songId, token, profileId } = {}) {
  const res = await fetch(`${BASE_URL}/favorites/${encodeURIComponent(songId)}`, {
    method: 'DELETE',
    headers: buildHeaders(token, profileId),
  });

  if (!res.ok && res.status !== 404) {
    throw new Error(`HTTP ${res.status}`);
  }

  return true;
}