const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export async function fetchSongs(options = {}) {
    const safeOptions =
        options && typeof options === 'object'
            ? options
            : { category: options };

    const { search = '', artistId = null, category = null } = safeOptions;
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

    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
}

export async function fetchSongById(id) {
    const res = await fetch(`${BASE_URL}/songs/${encodeURIComponent(id)}`);
    if (res.status === 404) {
        return null;
    }
    if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
}