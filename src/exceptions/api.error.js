export class ApiError extends Error {
  constructor({ message, status, errors = {} }) {
    super(message);

    this.status = status;
    this.errors = errors;
  }

  static badRequest(message = 'Bad request', errors) {
    return new ApiError({
      message,
      errors,
      status: 400,
    });
  }

  static unauthorized(message = 'Unauthorized user', errors) {
    return new ApiError({
      message,
      errors,
      status: 401,
    });
  }

  static forbidden(message = 'Forbidden', errors) {
    return new ApiError({
      message,
      errors,
      status: 403,
    });
  }

  static conflict(message = 'Conflict', errors) {
    return new ApiError({
      message,
      errors,
      status: 409,
    });
  }
}
