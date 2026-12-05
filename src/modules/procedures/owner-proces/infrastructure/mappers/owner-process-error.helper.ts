interface StructuredApiError {
  message?: string | string[];
  status?: number;
  data?: {
    message?: string | string[];
    error?: string;
  };
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function extractOwnerProcessErrorMessage(
  error: unknown,
  fallback = 'Ocurrió un error inesperado al procesar su solicitud.',
): string {
  if (typeof error === 'string' && error.trim()) {
    return error.trim();
  }

  if (isObjectRecord(error)) {
    const structured = error as StructuredApiError;
    const nested = structured.data?.message;
    if (Array.isArray(nested) && nested.length > 0) {
      return nested.join('. ');
    }
    if (typeof nested === 'string' && nested.trim()) {
      return nested.trim();
    }

    const direct = structured.message;
    if (Array.isArray(direct) && direct.length > 0) {
      return direct.join('. ');
    }
    if (typeof direct === 'string' && direct.trim()) {
      return direct.trim();
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
}
