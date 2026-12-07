import { useState, type FormEvent } from 'react';

import type { Language } from '../../../shared/config/locale';
import { authApi } from '../api/auth-api';
import { clampPhoneInput, hasLoginErrors, validateLoginCredentials } from '../lib/validate-login';
import type { AuthApi, AuthUser, LoginFormErrors, LoginFormStatus } from '../types/auth';

export type UseLoginFormOptions = {
  authApi?: AuthApi;
  language?: Language;
  onSuccess?: (user: AuthUser) => void;
};

export function useLoginForm(options: UseLoginFormOptions = {}) {
  const api = options.authApi ?? authApi;
  const language = options.language ?? 'en';
  const [phone, setPhoneState] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [status, setStatus] = useState<LoginFormStatus>('idle');
  const [user, setUser] = useState<AuthUser | null>(null);

  function setPhone(value: string) {
    setPhoneState(clampPhoneInput(value));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateLoginCredentials({ phone, password }, language);
    if (hasLoginErrors(nextErrors)) {
      setErrors(nextErrors);
      setStatus('error');
      setUser(null);
      return;
    }

    setErrors({});
    setStatus('submitting');
    setUser(null);

    const result = await api.login({ phone, password, rememberMe });
    if (!result.ok) {
      setStatus('error');
      setErrors({ form: result.message });
      return;
    }

    setStatus('success');
    setUser(result.user);
    options.onSuccess?.(result.user);
  }

  // Re-validate in the active language when field errors are already showing.
  const displayErrors: LoginFormErrors =
    errors.phone || errors.password
      ? {
          ...validateLoginCredentials({ phone, password }, language),
          ...(errors.form ? { form: errors.form } : {}),
        }
      : errors;

  return {
    phone,
    setPhone,
    password,
    setPassword,
    rememberMe,
    setRememberMe,
    errors: displayErrors,
    status,
    user,
    isSubmitting: status === 'submitting',
    handleSubmit,
  };
}
