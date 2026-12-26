import type { Language } from '../../../shared/config/locale';
import type { CaptchaChallenge, CaptchaProof } from '../types/auth';
import { authCopy } from './auth-copy';
import { validateCaptchaInput } from './validate-signup';

/** Client-side gate before send-otp / forgot-password. The API still verifies the proof. */
export function validateCaptchaReady(
  challenge: CaptchaChallenge | null,
  captchaInput: string,
  captchaToken: string,
  language: Language = 'en',
): string | undefined {
  const copy = authCopy(language);
  if (!challenge) return copy.refreshCaptcha;
  if (challenge.provider === 'turnstile') {
    if (!captchaToken.trim()) return copy.completeCaptcha;
    return undefined;
  }
  return validateCaptchaInput(captchaInput, language);
}

export function buildCaptchaProof(
  challenge: CaptchaChallenge,
  captchaInput: string,
  captchaToken: string,
): CaptchaProof {
  if (challenge.provider === 'turnstile') {
    return { provider: 'turnstile', captchaToken: captchaToken.trim() };
  }
  return {
    provider: 'local',
    captchaKey: challenge.captchaKey,
    captchaValue: captchaInput,
  };
}

export function captchaRequestBody(
  proof: CaptchaProof,
): { captcha_token: string } | { captcha_key: string; captcha_value: string } {
  if (proof.provider === 'turnstile') {
    return { captcha_token: proof.captchaToken };
  }
  return {
    captcha_key: proof.captchaKey,
    // django-simple-captcha compares the raw typed value (ignore spaces users may add).
    captcha_value: proof.captchaValue.replace(/\s+/g, ''),
  };
}
