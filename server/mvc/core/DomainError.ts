export class DomainError extends Error {
  public readonly status: number;

  constructor(message: string, status = 422) {
    super(message);
    this.name = 'DomainError';
    this.status = status;
  }
}
