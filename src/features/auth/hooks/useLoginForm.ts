import { useState, type FormEvent } from 'react';

import { authApi } from '../api/auth-api';
import { hasLoginErrors, validateLoginCredentials } from '../lib/validate-login';
import type { AuthApi, AuthUser, LoginFormErrors, LoginFormStatus } from '../types/auth';

export type UseLoginFormOptions = {
  authApi?: AuthApi;
  onSuccess?: (user: AuthUser) => void;
};

export function useLoginForm(options: UseLoginFormOptions = {}) {
  const api = options.authApi ?? authApi;
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [status, setStatus] = useState<LoginFormStatus>('idle');
  const [user, setUser] = useState<AuthUser | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateLoginCredentials({ phone, password });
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

  return {
    phone,
    setPhone,
    password,
    setPassword,
    rememberMe,
    setRememberMe,
    errors,
    status,
    user,
    isSubmitting: status === 'submitting',
    handleSubmit,
  };
}
