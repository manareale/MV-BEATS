const BASE_URL = 'http://localhost:3000';

export async function fetchSongs({ search = '', artistId = null } = {}) {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if(artistId) params.set('artistId', String(artistId));

    const query = params.toString();
    const url = `${BASE_URL}/songs${query ? `${query}` : ''}`;

    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`Http ${res.status}`);
    }
    return res.json();
}
//trying things
