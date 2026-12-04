export type LoginCredentials = {
  phone: string;
  password: string;
  rememberMe: boolean;
};

export type RegisterCredentials = {
  phone: string;
  password: string;
  confirmPassword: string;
  otp: string;
};

export type SendOtpCredentials = {
  phone: string;
  captchaKey: string;
  captchaValue: string;
};

export type CaptchaChallenge = {
  captchaKey: string;
  /** Same-origin or absolute URL for the challenge image. */
  captchaImageUrl: string;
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

export type RegisterSuccess = {
  ok: true;
  user: AuthUser;
};

export type RegisterFailure = {
  ok: false;
  code: 'invalid_input' | 'validation' | 'network';
  message: string;
  /** When set, show the message on that field instead of the form toast. */
  field?: 'password' | 'confirmPassword' | 'otp' | 'phone';
};

export type RegisterResult = RegisterSuccess | RegisterFailure;

export type SendOtpSuccess = { ok: true; phone: string };

export type SendOtpFailure = {
  ok: false;
  code: 'invalid_input' | 'validation' | 'network';
  message: string;
};

export type SendOtpResult = SendOtpSuccess | SendOtpFailure;

export type FetchCaptchaSuccess = { ok: true; challenge: CaptchaChallenge };

export type FetchCaptchaFailure = {
  ok: false;
  code: 'network';
  message: string;
};

export type FetchCaptchaResult = FetchCaptchaSuccess | FetchCaptchaFailure;

/** Feature auth port — real adapter in `api/auth-api.ts`, mocks only in tests. */
export type AuthApi = {
  login: (credentials: LoginCredentials) => Promise<LoginResult>;
  fetchCaptcha: () => Promise<FetchCaptchaResult>;
  sendOtp: (credentials: SendOtpCredentials) => Promise<SendOtpResult>;
  register: (credentials: RegisterCredentials) => Promise<RegisterResult>;
};

export type LoginFormErrors = {
  phone?: string;
  password?: string;
  form?: string;
};

export type LoginFormStatus = 'idle' | 'submitting' | 'success' | 'error';

export type SignupFormErrors = {
  phone?: string;
  password?: string;
  confirmPassword?: string;
  captcha?: string;
  otp?: string;
  form?: string;
};

export type SignupFormStatus =
  'idle' | 'loading_captcha' | 'submitting' | 'sending_otp' | 'success' | 'error';
