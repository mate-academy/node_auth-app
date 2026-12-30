let accessToken = null;

function get() {
  return accessToken;
}

function save(token) {
  accessToken = token;
}

function remove() {
  accessToken = null;
}

export const accessTokenService = {
  get,
  save,
  remove,
};
