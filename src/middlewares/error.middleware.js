import { ApiError } from '../exceptions/api.error.js';

export const errorMiddleware = (error, req, res, next) => {
  if (res.headersSent) {
    return next(new Error('Request failed after headers were sent'));
  }

  if (error instanceof ApiError) {
    return res
      .status(error.status)
      .json({ message: error.message, errors: error.errors });
  }

  const clientErrors = {
    'entity.parse.failed': [400, 'Invalid JSON body'],
    'request.aborted': [400, 'Incomplete request body'],
    'request.size.invalid': [400, 'Invalid request size'],
    'entity.too.large': [413, 'Request body is too large'],
    'encoding.unsupported': [415, 'Unsupported request encoding'],
    'charset.unsupported': [415, 'Unsupported request charset'],
  };
  const clientError =
    Object.hasOwn(clientErrors, error.type) && clientErrors[error.type];

  if (clientError) {
    const [status, message] = clientError;

    return res.status(status).json({ message });
  }

  console.error('Unhandled API request error');

  return res.status(500).json({ message: 'Internal server error' });
};
