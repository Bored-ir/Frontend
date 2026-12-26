import type { Language } from '../../../shared/config/locale';
import { authCopy } from './auth-copy';
import { SIGNUP_PASSWORD_RULE_MESSAGE } from './validate-signup';

const ENGLISH_TO_PERSIAN: Record<string, string> = {
  'Invalid phone number or password.': 'شماره موبایل یا رمز عبور نادرست است.',
  'Phone number or password is incorrect. Try the demo credentials.':
    'شماره موبایل یا رمز عبور نادرست است.',
  'Unable to log in with provided credentials.': 'شماره موبایل یا رمز عبور نادرست است.',
  'Could not reach the server. Check your connection and try again.':
    'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.',
  'Network error. Check your connection and try again.':
    'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.',
  'Something went wrong. Please try again.': 'مشکلی پیش آمد. دوباره تلاش کنید.',
  'Could not load captcha. Please try again.': 'بارگذاری کد تصویر ممکن نشد. دوباره تلاش کنید.',
  'Could not send the SMS code. Try again.': 'ارسال کد پیامک ممکن نشد. دوباره تلاش کنید.',
  'Could not create your account. Check the details and try again.':
    'ساخت حساب ممکن نشد. اطلاعات را بررسی کنید و دوباره تلاش کنید.',
  'Could not send the reset SMS. Try again.': 'ارسال پیامک بازیابی ممکن نشد. دوباره تلاش کنید.',
  'Could not reset your password. Check the details and try again.':
    'بازیابی رمز عبور ممکن نشد. اطلاعات را بررسی کنید و دوباره تلاش کنید.',
  'Invalid or expired verification code.': 'کد تأیید نامعتبر یا منقضی است.',
  'User with this phone does not exist.': 'کاربری با این شماره موبایل وجود ندارد.',
  [SIGNUP_PASSWORD_RULE_MESSAGE]:
    'رمز عبور باید حداقل ۸ کاراکتر باشد و حرف بزرگ، حرف کوچک، عدد و کاراکتر ویژه داشته باشد.',
  'Passwords do not match.': 'رمزهای عبور یکسان نیستند.',
  'Enter a valid phone number.': 'شماره موبایل معتبر وارد کنید.',
  'Invalid captcha.': 'کد تصویر نادرست است.',
  'A CAPTCHA challenge is required.': 'انجام چالش امنیتی لازم است.',
  'The security code is incorrect, or it has expired.': 'کد امنیتی نادرست است یا منقضی شده است.',
  'The CAPTCHA service is temporarily unavailable. Please try again.':
    'سرویس کد امنیتی موقتاً در دسترس نیست. دوباره تلاش کنید.',
  'Complete the captcha challenge.': 'چالش امنیتی را کامل کنید.',
  'Invalid verification code.': 'کد تأیید نادرست است.',
  'This password is too common.': 'این رمز عبور خیلی رایج است.',
  'This password is entirely numeric.': 'رمز عبور نباید فقط عدد باشد.',
};

/** Map known English auth/API messages; keep unknown server text as-is. */
export function localizeAuthMessage(message: string, language: Language): string {
  if (language !== 'fa') return message;
  const trimmed = message.trim();
  if (ENGLISH_TO_PERSIAN[trimmed]) return ENGLISH_TO_PERSIAN[trimmed];

  const copy = authCopy('fa');
  if (
    trimmed === copy.passwordRule ||
    trimmed.includes('uppercase, lowercase, number') ||
    /upper.?case.*lower.?case.*number.*special/i.test(trimmed)
  ) {
    return copy.passwordRule;
  }

  return message;
}
