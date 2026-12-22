const WINDOW_MS = 60_000;

function perMinute(limit: number) {
  return {
    default: {
      limit,
      ttl: WINDOW_MS,
    },
  };
}

export const AUTH_RATE_LIMITS = {
  signUp: perMinute(5),
  signIn: perMinute(10),
  refresh: perMinute(30),
  tfa: perMinute(5),
  email: perMinute(3),
  confirmation: perMinute(10),
  changePassword: perMinute(5),
};
