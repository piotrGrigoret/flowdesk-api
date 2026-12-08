
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from 'vitest';
import { z } from 'zod';

import { buildApp } from '../app.js';
import { AppError } from '../errors/app.error.js';

const app = buildApp();

// Временные маршруты нужны только для проверки error handler.
app.get('/__test/app-error', async () => {
  throw new AppError('Test application error', 422);
});

app.get('/__test/zod-error', async () => {
  return z.string().parse(123);
});

app.get('/__test/unknown-error', async () => {
  throw new Error('Internal database details');
});

beforeAll(async () => {
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

describe('Global error handler', () => {
  it('handles AppError with its status code', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/__test/app-error',
    });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toEqual({
      error: 'Test application error',
    });
  });

  it('handles ZodError as 400 Validation Error', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/__test/zod-error',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe('Validation Error');
    expect(response.json().details).toBeInstanceOf(Array);
  });

  it('hides internal details of unknown errors', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/__test/unknown-error',
    });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: 'Internal Server Error',
    });
    expect(response.body).not.toContain('Internal database details');
  });
});
