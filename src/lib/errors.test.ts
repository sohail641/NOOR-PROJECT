import { describe, expect, it, vi } from 'vitest';
import { getFriendlyErrorMessage, handleSupabaseError } from './errors';

describe('getFriendlyErrorMessage', () => {
  it('maps known Postgres error codes to friendly messages', () => {
    expect(getFriendlyErrorMessage({ code: '23514', message: 'check failed' }, 'save settings')).toContain(
      'outside the allowed range',
    );
    expect(getFriendlyErrorMessage({ code: '42501', message: 'rls failed' }, 'create zikr')).toContain(
      'not allowed',
    );
    expect(getFriendlyErrorMessage({ code: '23505', message: 'dup key' }, 'save reading history')).toContain(
      'already exists',
    );
  });

  it('returns a generic message for unknown errors without leaking raw details', () => {
    const msg = getFriendlyErrorMessage(
      { code: '99999', message: 'SELECT * FROM secret_table WHERE key=123' },
      'save session',
    );
    expect(msg).toBe('Could not save session. Please try again.');
    expect(msg).not.toContain('SELECT');
    expect(msg).not.toContain('secret_table');
  });

  it('handles null or non-object errors safely', () => {
    expect(getFriendlyErrorMessage(null, 'save')).toBe('Could not save. Please try again.');
  });
});

describe('handleSupabaseError', () => {
  it('logs the full error to console.error and returns the friendly message', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const err = { code: '23514', message: 'violates check constraint' };
    const result = handleSupabaseError(err, 'save settings');
    expect(spy).toHaveBeenCalledWith('[NOOR] Failed to save settings:', err);
    expect(result).toContain('outside the allowed range');
    spy.mockRestore();
  });
});
