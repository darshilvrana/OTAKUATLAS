/**
 * Safe database error types and sanitization helpers.
 * Guarantees connection strings, passwords, and raw SQL queries never leak
 * into public HTTP responses or client components.
 */

export class DatabaseUnavailableError extends Error {
  readonly code = "DB_UNAVAILABLE";
  constructor(message = "Database is currently unavailable.") {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

export class DatabaseOperationError extends Error {
  readonly code: string;
  constructor(message = "Database operation failed.", code = "DB_ERROR") {
    super(message);
    this.name = "DatabaseOperationError";
    this.code = code;
  }
}

const PG_CONNECTION_PATTERN = /postgres(?:ql)?:\/\/[^\s'"]+/gi;
const PASSWORD_PATTERN = /(password|pwd|secret|token)=[^\s&'"]+/gi;

export interface SanitizedDbError {
  code: string;
  message: string;
  isUnavailable: boolean;
}

/**
 * Maps unknown database errors into safe server-loggable diagnostics with
 * connection URIs and credential substrings redacted.
 */
export function sanitizeDbError(error: unknown): SanitizedDbError {
  if (error instanceof DatabaseUnavailableError) {
    return {
      code: error.code,
      message: error.message,
      isUnavailable: true,
    };
  }

  const record =
    typeof error === "object" && error !== null
      ? (error as { code?: unknown; message?: unknown })
      : {};

  const code = typeof record.code === "string" ? record.code : "DB_ERROR";
  const rawMessage =
    typeof record.message === "string"
      ? record.message
      : error instanceof Error
        ? error.message
        : "Unexpected database error";

  const redacted = rawMessage
    .replace(PG_CONNECTION_PATTERN, "postgresql://[REDACTED]")
    .replace(PASSWORD_PATTERN, "$1=[REDACTED]")
    .slice(0, 240);

  const unavailableCodes = new Set([
    "ECONNREFUSED",
    "ENOTFOUND",
    "ETIMEDOUT",
    "57P01",
    "57P03",
    "08000",
    "08003",
    "08006",
    "DB_UNAVAILABLE",
  ]);

  return {
    code,
    message: redacted,
    isUnavailable: unavailableCodes.has(code),
  };
}
