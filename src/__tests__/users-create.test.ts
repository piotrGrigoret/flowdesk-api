
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

vi.mock('../users/users.service.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../users/users.service.js')>();

  return {
    ...actual,
    registerUser: vi.fn(),
  };
});

import { registerUser } from '../users/users.service.js';
import { buildApp } from '../app.js';

const app = buildApp();

const createdUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  email: 'newuser@example.com',
  password_hash: '$2b$12$examplehash',
  role: 'user' as const,
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  updated_at: new Date('2026-01-01T00:00:00.000Z'),
};

beforeAll(async () => {
  await app.ready();
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterAll(async () => {
  await app.close();
});

const createToken = () =>
  app.jwt.sign({
    sub: '660e8400-e29b-41d4-a716-446655440000',
    email: 'admin@example.com',
    role: 'admin',
  });

describe('POST /users', () => {
  it('returns 401 without a token', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/users',
      payload: {
        email: 'newuser@example.com',
        password: 'password123',
      },
    });

    expect(response.statusCode).toBe(401);
    expect(registerUser).not.toHaveBeenCalled();
  });

  it('creates a user and returns 201', async () => {
    vi.mocked(registerUser).mockResolvedValue(createdUser);

    const response = await app.inject({
      method: 'POST',
      url: '/users',
      headers: {
        authorization: `Bearer ${createToken()}`,
      },
      payload: {
        email: 'newuser@example.com',
        password: 'password123',
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: createdUser.id,
      email: createdUser.email,
      role: createdUser.role,
      created_at: createdUser.created_at.toISOString(),
      updated_at: createdUser.updated_at.toISOString(),
    });

    expect(response.json()).not.toHaveProperty('password_hash');
    expect(registerUser).toHaveBeenCalledWith(
      'newuser@example.com',
      'password123',
    );
  });

  it('returns 400 for invalid user data', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/users',
      headers: {
        authorization: `Bearer ${createToken()}`,
      },
      payload: {
        email: 'invalid-email',
        password: '123',
      },
    });

    expect(response.statusCode).toBe(400);
    expect(registerUser).not.toHaveBeenCalled();
  });

  it('returns 409 if the email already exists', async () => {
    const duplicateEmailError = Object.assign(
      new Error('Duplicate email'),
      { code: '23505' },
    );

    vi.mocked(registerUser).mockRejectedValue(duplicateEmailError);

    const response = await app.inject({
      method: 'POST',
      url: '/users',
      headers: {
        authorization: `Bearer ${createToken()}`,
      },
      payload: {
        email: 'newuser@example.com',
        password: 'password123',
      },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({
      error: 'Email already exists',
    });
  });
});
