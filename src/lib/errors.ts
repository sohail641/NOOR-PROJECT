export interface ErrorLike {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
}

export function getFriendlyErrorMessage(error: unknown, action = 'save changes'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as ErrorLike).code ?? '')
      : '';

  if (code === '23514') {
    return `Could not ${action}: one or more values are outside the allowed range.`;
  }
  if (code === '42501') {
    return `Could not ${action}: this action is not allowed.`;
  }
  if (code === '23505') {
    return `Could not ${action}: this record already exists.`;
  }
  return `Could not ${action}. Please try again.`;
}

export function handleSupabaseError(error: unknown, action = 'save changes'): string {
  console.error(`[NOOR] Failed to ${action}:`, error);
  return getFriendlyErrorMessage(error, action);
}
