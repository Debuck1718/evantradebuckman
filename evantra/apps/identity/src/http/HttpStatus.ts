/**
 * Standard HTTP status codes.
 */
export enum HttpStatus {

  OK = 200,

  CREATED = 201,

  ACCEPTED = 202,

  NO_CONTENT = 204,

  BAD_REQUEST = 400,

  UNAUTHORIZED = 401,

  FORBIDDEN = 403,

  NOT_FOUND = 404,

  METHOD_NOT_ALLOWED = 405,

  CONFLICT = 409,

  GONE = 410,

  /*
   * 423 is WebDAV's "Locked", used here
   * for a locked account. It used to be
   * declared without a value, which made
   * TypeScript auto-number it 501 — a
   * 501 "Not Implemented" response for a
   * locked account, which is both wrong
   * and confusing to anyone debugging.
   */
  LOCKED = 423,

  UNPROCESSABLE_ENTITY = 422,

  TOO_MANY_REQUESTS = 429,

  PAYLOAD_TOO_LARGE = 413,

  INTERNAL_SERVER_ERROR = 500,

  SERVICE_UNAVAILABLE = 503,

}
