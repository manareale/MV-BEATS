const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

let authState = {
  token: null,
  profileId: null,
};

export function setApiAuthContext({ token, profileId } = {}) {
  authState = {
    token: token ?? authState.token,
    profileId: profileId !== undefined ? profileId : authState.profileId,
  };
}

export function clearApiAuthContext() {
  authState = {
    token: null,
    profileId: null,
  };
}

function buildHeaders({ token = null, profileId = null } = {}) {
  const effectiveToken = token ?? authState.token;
  const effectiveProfileId = profileId ?? authState.profileId;

  const headers = {};
  if (effectiveToken) {
    headers.Authorization = `Bearer ${effectiveToken}`;
  }
  if (effectiveProfileId) {
    headers['X-Profile-Id'] = String(effectiveProfileId);
  }
  return headers;
}

export async function fetchSongs(options = {}) {
  const safeOptions =
    options && typeof options === 'object'
      ? options
      : { category: options };

  const {
    search = '',
    artistId = null,
    category = null,
    token = null,
    profileId = null,
  } = safeOptions;

  const params = new URLSearchParams();

  if (typeof search === 'string' && search.trim()) {
    params.set('search', search.trim());
  }

  if (artistId) {
    params.set('artistId', String(artistId));
  }

  if (category && String(category).trim()) {
    params.set('category', String(category).trim().toLowerCase());
  }

  const query = params.toString();
  const url = `${BASE_URL}/songs${query ? `?${query}` : ''}`;

  const res = await fetch(url, {
    headers: buildHeaders({ token, profileId }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchSongById(id, { token = null, profileId = null } = {}) {
  const res = await fetch(`${BASE_URL}/songs/${encodeURIComponent(id)}`, {
    headers: buildHeaders({ token, profileId }),
  });

  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}