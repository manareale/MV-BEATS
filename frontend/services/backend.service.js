import { apiRequest } from './api';

// --- AUTH ---
export function loginRequest(email, password) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function signUpRequest(email, password, displayName) {
  return apiRequest('/auth/sign-up', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName }),
  });
}

// --- PROFILES ---
export function getProfilesRequest() {
  return apiRequest('/profiles', {
    method: 'GET',
    requireProfile: false,
  });
}

export function createProfileRequest(name, avatarUri = null) {
  return apiRequest('/profiles', {
    method: 'POST',
    requireProfile: false,
    body: JSON.stringify({ name, avatarUri }),
  });
}

// --- FAVORITES ---
export function getFavoritesRequest(lastSync) {
  const query = lastSync ? `?lastSync=${encodeURIComponent(lastSync)}` : '';
  return apiRequest(`/favorites${query}`, {
    method: 'GET',
    requireProfile: true,
  });
}

export function addFavoriteRequest(songId) {
  return apiRequest('/favorites', {
    method: 'POST',
    requireProfile: true,
    body: JSON.stringify({ songId }),
  });
}

export function removeFavoriteRequest(songId) {
  return apiRequest(`/favorites/${songId}`, {
    method: 'DELETE',
    requireProfile: true,
  });
}

// --- PLAYLISTS ---
export function getPlaylistsRequest() {
  return apiRequest('/playlists', {
    method: 'GET',
    requireProfile: true,
  });
}

export function createPlaylistRequest(params) {
  return apiRequest('/playlists', {
    method: 'POST',
    requireProfile: true,
    body: JSON.stringify(params),
  });
}

export function getPlaylistByIdRequest(playlistId) {
  return apiRequest(`/playlists/${playlistId}`, {
    method: 'GET',
    requireProfile: true,
  });
}

export function addSongToPlaylistRequest(playlistId, songId) {
  return apiRequest(`/playlists/${playlistId}/songs`, {
    method: 'POST',
    requireProfile: true,
    body: JSON.stringify({ songId }),
  });
}

// --- SYNC ---
export function pushSyncRequest(operations) {
  return apiRequest('/sync/push', {
    method: 'POST',
    requireProfile: true,
    body: JSON.stringify({ operations }),
  });
}

export function pullSyncRequest(lastSync) {
  return apiRequest(`/sync/pull?lastSync=${encodeURIComponent(lastSync)}`, {
    method: 'GET',
    requireProfile: true,
  });
}
export function logoutRequest() {
  return apiRequest('/auth/logout', {
    method: 'POST',
    requireProfile: false,
  });
}