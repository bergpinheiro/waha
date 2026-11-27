import { UnprocessableEntityException } from '@nestjs/common';
import * as grpc from '@grpc/grpc-js';

/**
 * A request the engine refuses is an answer, not a server failure
 */
export function refusedRequestError(error: any): any {
  if (
    error?.code === grpc.status.INVALID_ARGUMENT ||
    error?.code === grpc.status.FAILED_PRECONDITION
  ) {
    return new UnprocessableEntityException(error.details ?? error.message);
  }
  return error;
}
