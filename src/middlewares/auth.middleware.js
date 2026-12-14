import jwt from 'jsonwebtoken';

export const attachUser = (req, res, next) => {
  const token = req.cookies?.accessToken;

  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      req.user = null;
    }
  }

  next();
};

export const guestOnly = (req, res, next) => {
  if (req.user) {
    return res.status(403).json({ message: 'You are already logged in' });
  }

  next();
};

export const authOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  next();
};
