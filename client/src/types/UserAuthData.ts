export interface UserAuthData {
  user: {
    id: string;
    email: string;
    name: string;
  };
  accessToken: string;
}
