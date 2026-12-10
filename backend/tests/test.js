import { describe, test, expect } from '@jest/globals';

function handleSongRequest({ isAuthenticated, body }) {
  if (!isAuthenticated) {
    return {
      status: 401,
      json: { erreur: 'Authentification requise.' },
    };
  }

  const title = String(body?.title || '').trim();
  if (!title) {
    return {
      status: 400,
      json: { erreur: 'Le titre de la chanson est obligatoire.' },
    };
  }

  return {
    status: 201,
    json: {
      id: 1,
      title,
      status: 'EN_ATTENTE',
    },
  };
}

describe('MV Beats - Backend', () => {
  test('Test 1 - Demande de chanson : 400 si vide, 201 si valide', () => {
    const emptyAttempt = handleSongRequest({
      isAuthenticated: true,
      body: { title: '   ' },
    });
    expect(emptyAttempt.status).toBe(400);

    const validAttempt = handleSongRequest({
      isAuthenticated: true,
      body: { title: 'Beat du Cégep' },
    });
    expect(validAttempt.status).toBe(201);
    expect(validAttempt.json.status).toBe('EN_ATTENTE');
  });
});