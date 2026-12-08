// frontend/services/artists.api.js
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

function normalizeArtist(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const songs = Array.isArray(raw.songs) ? raw.songs : [];
  return {
    ...raw,
    image: raw.image ?? raw.image_uri ?? raw.imageUri ?? null,
    songsCount: Number(raw.songsCount ?? raw.songs_count ?? songs.length ?? 0),
    songs,
  };
}

export async function fetchArtists(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const { search = '', hasImage = false } = safeOptions;
  const params = new URLSearchParams();

  if (typeof search === 'string' && search.trim()) {
    params.set('search', search.trim());
  }
  if (hasImage) {
    params.set('hasimage', 'true');
  }

  const query = params.toString();
  const url = `${BASE_URL}/api/artists${query ? `?${query}` : ''}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  return Array.isArray(data) ? data.map(normalizeArtist) : [];
}

export async function fetchArtistById(id) {
  const res = await fetch(`${BASE_URL}/api/artists/${encodeURIComponent(id)}`);
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  return normalizeArtist(data);
}

export async function fetchArtistSongs(id) {
  const res = await fetch(`${BASE_URL}/api/artists/${encodeURIComponent(id)}/songs`);
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}