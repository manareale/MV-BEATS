import test from 'node:test';
import assert from 'node:assert/strict';

function resolveApiBaseUrl(envValue) {
  const cleaned = String(envValue || '').trim().replace(/\/+$/, '');
  return cleaned || 'http://localhost:3000';
}

function addFavoriteWithCover(favorites, song) {
  const cover = song.coverUri || song.image || song.cover || null;
  const normalized = {
    ...song,
    cover,
    coverUri: cover,
    image: cover,
  };

  const exists = favorites.some((item) => String(item.id) === String(song.id));
  if (exists) {
    return favorites.map((item) =>
      String(item.id) === String(song.id) ? normalized : item
    );
  }
  return [...favorites, normalized];
}

function removeFavoriteById(favorites, songId) {
  return favorites.filter((item) => String(item.id) !== String(songId));
}

test('Test 2 - Favoris : ajout conserve coverUri/image, retrait supprime la chanson', () => {
  const song = {
    id: 12,
    title: 'Nuit d’hiver',
    artist: 'Artiste MV',
    cover: 'https://example.com/cover-12.jpg',
  };

  const afterAdd = addFavoriteWithCover([], song);
  assert.equal(afterAdd.length, 1);
  assert.equal(afterAdd[0].coverUri, 'https://example.com/cover-12.jpg');
  assert.equal(afterAdd[0].image, 'https://example.com/cover-12.jpg');

  const afterRemove = removeFavoriteById(afterAdd, 12);
  assert.equal(afterRemove.length, 0);
});

test('Test 3 - Configuration API : utilise EXPO_PUBLIC_API_URL ou repli sur localhost:3000', () => {
  assert.equal(
    resolveApiBaseUrl('http://192.168.1.50:3000/'),
    'http://192.168.1.50:3000'
  );
  assert.equal(resolveApiBaseUrl(''), 'http://localhost:3000');
  assert.equal(resolveApiBaseUrl(undefined), 'http://localhost:3000');
});