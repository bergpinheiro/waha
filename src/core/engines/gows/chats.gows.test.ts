import * as grpc from '@grpc/grpc-js';
import { UnprocessableEntityException } from '@nestjs/common';

import {
  eventToChatArchiveDTO,
  isChatArchiveEvent,
  refusedRequestError,
} from './chats.gows';
import * as gows from './types';

function archiveEvent(overrides: Partial<gows.Archive>): gows.Archive {
  return {
    JID: '123456789@lid',
    Timestamp: '2026-11-27T13:46:36-03:00',
    Action: { archived: true },
    FromFullSync: false,
    ...overrides,
  };
}

describe('eventToChatArchiveDTO', () => {
  it('converts the event to the chat.archive payload', () => {
    const dto = eventToChatArchiveDTO(archiveEvent({}));
    expect(dto).toEqual({
      id: '123456789@lid',
      archived: true,
      timestamp: 1795797996,
    });
  });

  it('keeps the phone number chats in the c.us format', () => {
    const dto = eventToChatArchiveDTO(
      archiveEvent({ JID: '5511999990000@s.whatsapp.net' }),
    );
    expect(dto.id).toBe('5511999990000@c.us');
  });

  it('drops the device of the chat', () => {
    expect(eventToChatArchiveDTO(archiveEvent({ JID: '123:5@lid' })).id).toBe(
      '123@lid',
    );
    expect(
      eventToChatArchiveDTO(
        archiveEvent({ JID: '5511999990000:7@s.whatsapp.net' }),
      ).id,
    ).toBe('5511999990000@c.us');
  });

  it('keeps groups and newsletters as they are', () => {
    expect(
      eventToChatArchiveDTO(archiveEvent({ JID: '1203630000@g.us' })).id,
    ).toBe('1203630000@g.us');
    expect(
      eventToChatArchiveDTO(archiveEvent({ JID: '1203630000@newsletter' })).id,
    ).toBe('1203630000@newsletter');
  });

  it('reads a missing archived flag as unarchived', () => {
    expect(
      eventToChatArchiveDTO(archiveEvent({ Action: {} as any })).archived,
    ).toBe(false);
    expect(
      eventToChatArchiveDTO(archiveEvent({ Action: undefined })).archived,
    ).toBe(false);
  });

  it('has no timestamp when the time is empty, zero or invalid', () => {
    for (const timestamp of [
      '0001-01-01T00:00:00Z',
      '',
      'abc',
      undefined as any,
    ]) {
      expect(
        eventToChatArchiveDTO(archiveEvent({ Timestamp: timestamp })).timestamp,
      ).toBeNull();
    }
  });
});

describe('isChatArchiveEvent', () => {
  it('accepts contacts and groups', () => {
    expect(isChatArchiveEvent(archiveEvent({}))).toBe(true);
    expect(isChatArchiveEvent(archiveEvent({ JID: '1203630000@g.us' }))).toBe(
      true,
    );
  });

  it('refuses the entry without a chat', () => {
    for (const jid of [
      '0@s.whatsapp.net',
      '0@lid',
      '0@c.us',
      '0:5@s.whatsapp.net',
      '',
      undefined,
    ]) {
      expect(isChatArchiveEvent(archiveEvent({ JID: jid }))).toBe(false);
    }
  });
});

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
