export type LoginCredentials = {
  phone: string;
  password: string;
  rememberMe: boolean;
};

export type AuthUser = {
  id: string;
  displayName: string;
  phone: string;
};

export type LoginSuccess = {
  ok: true;
  user: AuthUser;
};

export type LoginFailure = {
  ok: false;
  code: 'invalid_credentials' | 'validation' | 'network';
  message: string;
};

export type LoginResult = LoginSuccess | LoginFailure;

/** Feature auth port — real adapter in `api/auth-api.ts`, mocks only in tests. */
export type AuthApi = {
  login: (credentials: LoginCredentials) => Promise<LoginResult>;
};

export type LoginFormErrors = {
  phone?: string;
  password?: string;
  form?: string;
};

export type LoginFormStatus = 'idle' | 'submitting' | 'success' | 'error';
