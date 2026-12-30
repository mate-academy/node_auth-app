import { ApiError } from '../exeptions/api.error.js';

export const errorMiddleWare = (error, req, res, next) => {
  if (error instanceof ApiError) {
    return res.status(error.status).send({
      message: error.message,
      errors: error.errors,
    });
  }

  console.error('SERVER ERROR:', error);

  return res.status(500).send({
    message: 'Server error',
  });
};
