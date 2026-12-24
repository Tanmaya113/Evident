import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

import { RequestWithId } from '../middleware/request-id.middleware';

/** Express middleware reports bad requests as plain errors with a status. */
function clientErrorStatus(exception: unknown): number | undefined {
  const status = (exception as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 500
    ? status
    : undefined;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : (clientErrorStatus(exception) ?? HttpStatus.INTERNAL_SERVER_ERROR);

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    let message = 'An unexpected internal server error occurred.';
    let code = 'INTERNAL_SERVER_ERROR';
    let details: unknown = null;

    if (!(exception instanceof HttpException) && status < 500) {
      code = 'BAD_REQUEST';
      message =
        status === 413
          ? 'This is too large to send.'
          : 'The request could not be read.';
    } else if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (
      exceptionResponse &&
      typeof exceptionResponse === 'object' &&
      !Array.isArray(exceptionResponse)
    ) {
      const respObj = exceptionResponse as Record<string, unknown>;
      const raw = respObj['message'];
      // ValidationPipe reports one message per failed rule
      message = Array.isArray(raw)
        ? raw.join('; ')
        : typeof raw === 'string' && raw
          ? raw
          : message;
      code = (respObj['error'] as string) || code;
      details = respObj['details'] ?? null;
    }
    // Anything else is unexpected: log it below, but never send internals out

    const requestId =
      request.id || (request.headers['x-request-id'] as string) || 'unknown';

    const line = `[${request.method}] ${request.url} - Status: ${status} - RequestID: ${requestId} - Error: ${message}`;
    if (status >= 500) {
      this.logger.error(
        line,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(line);
    }

    response.status(status).json({
      success: false,
      error: {
        code,
        message,
        details,
        requestId,
        timestamp: new Date().toISOString(),
      },
    });
  }
}
