import { HttpException, HttpStatus, ArgumentsHost } from '@nestjs/common';
import { Response } from 'express';

import {
  RequestIdMiddleware,
  RequestWithId,
} from './middleware/request-id.middleware';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';
import { validateEnvironment } from './config/env.validation';

describe('Production Hardening', () => {
  it('should generate x-request-id header in RequestIdMiddleware', () => {
    const middleware = new RequestIdMiddleware();
    const req = { headers: {} } as RequestWithId;
    const setHeaderSpy = jest.fn();
    const res = { setHeader: setHeaderSpy } as unknown as Response;
    const nextSpy = jest.fn();

    middleware.use(req, res, nextSpy);

    expect(req.id).toBeDefined();
    expect(setHeaderSpy).toHaveBeenCalledWith('x-request-id', req.id);
    expect(nextSpy).toHaveBeenCalled();
  });

  it('should format standardized error envelope in AllExceptionsFilter', () => {
    const filter = new AllExceptionsFilter();
    const statusSpy = jest.fn().mockReturnThis();
    const jsonSpy = jest.fn();

    const mockHost = {
      switchToHttp: () => ({
        getRequest: () => ({
          id: 'req_123',
          method: 'GET',
          url: '/api/v1/test',
          headers: {},
        }),
        getResponse: () => ({ status: statusSpy, json: jsonSpy }),
      }),
    } as unknown as ArgumentsHost;

    filter.catch(
      new HttpException('Bad Request Sample', HttpStatus.BAD_REQUEST),
      mockHost,
    );

    expect(statusSpy).toHaveBeenCalledWith(400);
    const calls = jsonSpy.mock.calls as unknown as Array<
      [Record<string, unknown>]
    >;
    const body = calls[0]![0] as {
      success: boolean;
      error: { code: string; message: string; requestId: string };
    };

    expect(body.success).toBe(false);
    expect(body.error.message).toBe('Bad Request Sample');
    expect(body.error.requestId).toBe('req_123');
  });

  it('should validate valid environment configuration', () => {
    const env = validateEnvironment({
      NODE_ENV: 'test',
      PORT: '4000',
      DATABASE_URL: 'postgresql://localhost:5432/test',
    });

    expect(env.PORT).toBe(4000);
    expect(env.NODE_ENV).toBe('test');
  });

  it('should refuse a missing or published JWT secret in production', () => {
    const base = { NODE_ENV: 'production', DATABASE_URL: 'postgresql://x/y' };
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => validateEnvironment(base)).toThrow('JWT_SECRET');
    expect(() =>
      validateEnvironment({
        ...base,
        JWT_SECRET:
          'your-super-secret-jwt-key-minimum-32-characters-long-replace-this',
      }),
    ).toThrow('JWT_SECRET');
    expect(() =>
      validateEnvironment({ ...base, JWT_SECRET: 'r'.repeat(48) }),
    ).not.toThrow();
  });
});
