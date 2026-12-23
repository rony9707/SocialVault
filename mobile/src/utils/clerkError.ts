type ClerkErrorLike = {
  code?: string;
  message?: string;
  longMessage?: string;
  errors?: { code?: string; message?: string; longMessage?: string }[];
};

export function getErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const e = error as ClerkErrorLike;
  return e.code ?? e.errors?.[0]?.code;
}

export function getErrorMessage(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const e = error as ClerkErrorLike;
  return (
    e.longMessage ??
    e.errors?.[0]?.longMessage ??
    e.errors?.[0]?.message ??
    e.message
  );
}

export function errorText(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return getErrorMessage(error) ?? fallback;
}
