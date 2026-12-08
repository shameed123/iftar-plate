export class RequestError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 409 | 503,
    message: string,
    public available?: number,
    public field?: string,
  ) {
    super(message);
  }
}
