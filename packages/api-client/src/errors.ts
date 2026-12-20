/** A response from the API that wasn't a success. `message` is the API's own, when it sent one. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Whether the API rejected the session (no cookie, expired or revoked). */
export const isUnauthenticated = (error: unknown) =>
  error instanceof ApiError && error.status === 401;

/** Whether the API answered with this status, e.g. 409 for a project key that's taken. */
export const hasStatus = (error: unknown, status: number): error is ApiError =>
  error instanceof ApiError && error.status === status;
