import type { DuroodDailyTotal, TasbeehDailyTotal } from './types';

export function generateClientSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = Math.floor(Math.random() * 16);
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export interface SaveTasbeehRpcParams {
  p_client_id: string;
  p_type_id: string;
  p_count: number;
  p_target: number | null;
  p_started_at: string;
  p_finished_at: string;
  p_total_date: string;
}

export interface SaveDuroodRpcParams {
  p_client_id: string;
  p_type_id: string;
  p_count: number;
  p_started_at: string;
  p_finished_at: string;
  p_total_date: string;
}

export function buildSaveTasbeehParams(input: {
  clientId: string;
  typeId: string;
  count: number;
  target: number | null;
  startedAt: string;
  finishedAt: string;
  totalDate: string;
}): SaveTasbeehRpcParams {
  return {
    p_client_id: input.clientId,
    p_type_id: input.typeId,
    p_count: input.count,
    p_target: input.target,
    p_started_at: input.startedAt,
    p_finished_at: input.finishedAt,
    p_total_date: input.totalDate,
  };
}

export function buildSaveDuroodParams(input: {
  clientId: string;
  typeId: string;
  count: number;
  startedAt: string;
  finishedAt: string;
  totalDate: string;
}): SaveDuroodRpcParams {
  return {
    p_client_id: input.clientId,
    p_type_id: input.typeId,
    p_count: input.count,
    p_started_at: input.startedAt,
    p_finished_at: input.finishedAt,
    p_total_date: input.totalDate,
  };
}

export interface SaveSessionRpcResponse<TSession, TDailyTotal> {
  session: TSession | null;
  daily_total: TDailyTotal | null;
  inserted: boolean;
}

export function parseSaveTasbeehResult(
  data: unknown,
): SaveSessionRpcResponse<{ id: string; count: number; started_at: string; type_id: string }, TasbeehDailyTotal> | null {
  if (!data || typeof data !== 'object') return null;
  const obj = data as Record<string, unknown>;
  return {
    session: (obj.session as { id: string; count: number; started_at: string; type_id: string } | null) ?? null,
    daily_total: (obj.daily_total as TasbeehDailyTotal | null) ?? null,
    inserted: Boolean(obj.inserted),
  };
}

export function parseSaveDuroodResult(
  data: unknown,
): SaveSessionRpcResponse<{ id: string; count: number; started_at: string; type_id: string }, DuroodDailyTotal> | null {
  if (!data || typeof data !== 'object') return null;
  const obj = data as Record<string, unknown>;
  return {
    session: (obj.session as { id: string; count: number; started_at: string; type_id: string } | null) ?? null,
    daily_total: (obj.daily_total as DuroodDailyTotal | null) ?? null,
    inserted: Boolean(obj.inserted),
  };
}
