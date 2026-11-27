import * as grpc from '@grpc/grpc-js';
import { UnprocessableEntityException } from '@nestjs/common';

import { refusedRequestError } from './chats.gows';

describe('refusedRequestError', () => {
  it('answers 422 for a request the engine refuses', () => {
    for (const code of [
      grpc.status.INVALID_ARGUMENT,
      grpc.status.FAILED_PRECONDITION,
    ]) {
      const error = refusedRequestError({ code: code, details: 'no messages' });
      expect(error).toBeInstanceOf(UnprocessableEntityException);
      expect(error.message).toBe('no messages');
    }
  });

  it('uses the message when there are no details', () => {
    const error = refusedRequestError({
      code: grpc.status.FAILED_PRECONDITION,
      message: 'not synced',
    });
    expect(error.message).toBe('not synced');
  });

  it('keeps every other failure as it came', () => {
    const unavailable = { code: grpc.status.UNAVAILABLE, details: 'down' };
    expect(refusedRequestError(unavailable)).toBe(unavailable);
  });
});
