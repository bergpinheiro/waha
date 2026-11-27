import { UnprocessableEntityException } from '@nestjs/common';
import * as grpc from '@grpc/grpc-js';
import { toCusFormat } from '@waha/core/utils/jids';
import { ChatArchiveEvent } from '@waha/structures/chats.dto';

import * as gows from './types';

function toSeconds(timestamp: string): number | null {
  const time = new Date(timestamp).getTime();
  if (!Number.isFinite(time) || time <= 0) {
    return null;
  }
  return Math.floor(time / 1000);
}

/**
 * Converts a GOWS Archive event to a ChatArchiveEvent DTO
 */
export function eventToChatArchiveDTO(event: gows.Archive): ChatArchiveEvent {
  return {
    id: toCusFormat(event.JID),
    archived: event.Action?.archived === true,
    timestamp: toSeconds(event.Timestamp),
  };
}

/**
 * The app state can hold entries without a real chat, like 0@s.whatsapp.net
 */
export function isChatArchiveEvent(event: gows.Archive): boolean {
  const user = event.JID?.split('@')[0]?.split(':')[0];
  return !!user && user !== '0';
}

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
