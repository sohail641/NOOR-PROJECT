import { describe, expect, it } from 'vitest';
import {
  buildSaveDuroodParams,
  buildSaveTasbeehParams,
  generateClientSessionId,
  parseSaveDuroodResult,
  parseSaveTasbeehResult,
} from './sessionSave';

describe('sessionSave helpers', () => {
  it('generates distinct UUID-shaped client session IDs', () => {
    const a = generateClientSessionId();
    const b = generateClientSessionId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(b).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(a).not.toBe(b);
  });

  it('builds save_tasbeeh_session RPC params without user_id', () => {
    const params = buildSaveTasbeehParams({
      clientId: '11111111-1111-4111-8111-111111111111',
      typeId: '22222222-2222-4222-8222-222222222222',
      count: 33,
      target: 33,
      startedAt: '2026-12-16T12:00:00.000Z',
      finishedAt: '2026-12-16T12:02:00.000Z',
      totalDate: '2026-12-16',
    });

    expect(params).toEqual({
      p_client_id: '11111111-1111-4111-8111-111111111111',
      p_type_id: '22222222-2222-4222-8222-222222222222',
      p_count: 33,
      p_target: 33,
      p_started_at: '2026-12-16T12:00:00.000Z',
      p_finished_at: '2026-12-16T12:02:00.000Z',
      p_total_date: '2026-12-16',
    });
    expect('user_id' in params).toBe(false);
    expect('p_user_id' in params).toBe(false);
  });

  it('builds save_durood_session RPC params without user_id', () => {
    const params = buildSaveDuroodParams({
      clientId: '11111111-1111-4111-8111-111111111111',
      typeId: '33333333-3333-4333-8333-333333333333',
      count: 100,
      startedAt: '2026-12-16T12:00:00.000Z',
      finishedAt: '2026-12-16T12:05:00.000Z',
      totalDate: '2026-12-16',
    });

    expect(params).toEqual({
      p_client_id: '11111111-1111-4111-8111-111111111111',
      p_type_id: '33333333-3333-4333-8333-333333333333',
      p_count: 100,
      p_started_at: '2026-12-16T12:00:00.000Z',
      p_finished_at: '2026-12-16T12:05:00.000Z',
      p_total_date: '2026-12-16',
    });
    expect('user_id' in params).toBe(false);
    expect('p_user_id' in params).toBe(false);
  });

  it('parses RPC responses and handles invalid payloads safely', () => {
    expect(parseSaveTasbeehResult(null)).toBeNull();
    expect(parseSaveDuroodResult('bad')).toBeNull();

    const parsed = parseSaveTasbeehResult({
      session: { id: 's1', count: 33, started_at: '2026-12-16T12:00:00Z', type_id: 't1' },
      daily_total: { id: 'd1', total_date: '2026-12-16', type_id: 't1', total: 66 },
      inserted: true,
    });
    expect(parsed?.inserted).toBe(true);
    expect(parsed?.daily_total?.total).toBe(66);
    expect(parsed?.session?.id).toBe('s1');
  });
});
