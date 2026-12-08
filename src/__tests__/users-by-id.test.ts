
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import type { UserResponse } from '../users/users.schema.js';

vi.mock('../users/users.service.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../users/users.service.js')>();

  return {
    ...actual,
    getUserById: vi.fn(),
  };
});

import { getUserById } from '../users/users.service.js';
import { buildApp } from '../app.js';

const app = buildApp();

const expectedUser: UserResponse = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  email: 'user@example.com',
  role: 'user',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

const createToken = () =>
  app.jwt.sign({
    sub: expectedUser.id,
    email: expectedUser.email,
    role: expectedUser.role,
  });

beforeAll(async () => {
  await app.ready();
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterAll(async () => {
  await app.close();
});

describe('GET /users/:id', () => {
  it('returns 401 without a token', async () => {
    const response = await app.inject({
      method: 'GET',
      url: `/users/${expectedUser.id}`,
    });

    expect(response.statusCode).toBe(401);
    expect(getUserById).not.toHaveBeenCalled();
  });

  it('returns 200 for an existing user', async () => {
    vi.mocked(getUserById).mockResolvedValue(expectedUser);

    const response = await app.inject({
      method: 'GET',
      url: `/users/${expectedUser.id}`,
      headers: {
        authorization: `Bearer ${createToken()}`,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(expectedUser);
    expect(getUserById).toHaveBeenCalledWith(expectedUser.id);
  });

  it('returns 404 if the user does not exist', async () => {
    vi.mocked(getUserById).mockResolvedValue(null);

    const response = await app.inject({
      method: 'GET',
      url: `/users/${expectedUser.id}`,
      headers: {
        authorization: `Bearer ${createToken()}`,
      },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      message: 'User not found',
    });
  });

  it('returns 401 for an invalid UUID without a token', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/users/not-a-uuid',
    });

    expect(response.statusCode).toBe(401);
    expect(getUserById).not.toHaveBeenCalled();
  });
});
