
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from 'vitest';

import { buildApp } from '../app.js';

const app = buildApp();

beforeAll(async () => {
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

describe('JWT verification', () => {
  it('rejects a token with an invalid signature', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: {
        authorization: 'Bearer invalid.token.signature',
      },
    });

    expect(response.statusCode).toBe(401);
  });

  it('rejects an expired token', async () => {
    const token = app.jwt.sign(
      {
        sub: '550e8400-e29b-41d4-a716-446655440000',
        email: 'user@example.com',
        role: 'user',
      },
      {
        expiresIn: -1,
      },
    );

    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: {
        authorization: `Bearer ${token}`,
      },
    });

    expect(response.statusCode).toBe(401);
  });

  it('rejects a token with an empty sub', async () => {
    const token = app.jwt.sign({
        sub: '',
        email: 'user@example.com',
        role: 'user',
    });

    const response = await app.inject({
        method: 'GET',
        url: '/auth/me',
        headers: {
        authorization: `Bearer ${token}`,
        },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
        error: 'Invalid token',
    });
  });
});
