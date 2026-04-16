'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight, Check, CheckCircle2, Eye, EyeOff, Loader2, X } from 'lucide-react';

interface ApiErrorResponse {
  message?: string;
  error?: string;
}

async function resetPasswordApi(token: string, newPassword: string, confirmPassword: string) {
  const rawBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  const baseUrl = (rawBaseUrl || '').trim().replace(/\/$/, '');

  if (!baseUrl) {
    throw new Error('API base URL is not configured.');
  }

  const response = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      token,
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),
  });

  if (!response.ok) {
    let errorMessage = 'An unexpected error occurred. Please try again.';

    if ([400, 401, 403].includes(response.status)) {
      try {
        const data = (await response.json()) as ApiErrorResponse;
        errorMessage = data.message || data.error || 'Invalid or expired reset link.';
      } catch {
        errorMessage = 'Invalid request. Please check your data and try again.';
      }
    } else if (response.status >= 500) {
      errorMessage = 'Our servers are experiencing issues. Please try again later.';
    }

    throw new Error(errorMessage);
  }

  return response.json();
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [status, setStatus] = useState<'initializing' | 'invalid_link' | 'idle' | 'submitting' | 'success' | 'error'>('initializing');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const urlToken = searchParams.get('token')?.trim() || '';
    const storedToken = (typeof window !== 'undefined' ? sessionStorage.getItem('reset_token') : '') || '';
    const activeToken = urlToken || storedToken;

    if (!activeToken) {
      setStatus('invalid_link');
      return;
    }

    setToken(activeToken);
    setStatus('idle');

    if (typeof window !== 'undefined') {
      sessionStorage.setItem('reset_token', activeToken);
    }
  }, [searchParams]);

  const rules = useMemo(
    () => [
      { id: 'length', label: 'Minimum 8 characters', met: password.length >= 8 },
      { id: 'uppercase', label: 'At least one uppercase letter', met: /[A-Z]/.test(password) },
      { id: 'lowercase', label: 'At least one lowercase letter', met: /[a-z]/.test(password) },
      { id: 'number', label: 'At least one number', met: /[0-9]/.test(password) },
      { id: 'special', label: 'At least one special character', met: /[^A-Za-z0-9]/.test(password) },
    ],
    [password],
  );

  const rulesMetCount = rules.filter((rule) => rule.met).length;
  const isPasswordValid = rulesMetCount === rules.length;
  const passwordsMatch = password === confirmPassword && password.length > 0;
  const isFormValid = isPasswordValid && passwordsMatch;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!isFormValid || !token) {
      return;
    }

    setStatus('submitting');
    setErrorMessage('');

    try {
      await resetPasswordApi(token, password, confirmPassword);
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('reset_token');
      }
      setStatus('success');
    } catch (error: unknown) {
      const errorText = error instanceof Error ? error.message : 'Unexpected error occurred.';
      if (errorText.includes('Failed to fetch')) {
        setErrorMessage('Network connection failed. Please check your internet and try again.');
      } else {
        setErrorMessage(errorText);
      }
      setStatus('error');
    }
  };

  if (status === 'initializing') {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#00FF7F]" />
      </div>
    );
  }

  if (status === 'invalid_link') {
    return (
      <div className="animate-in zoom-in space-y-6 text-center duration-500 fade-in">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 shadow-[0_0_30px_rgba(255,255,255,0.05)]">
          <AlertCircle className="h-8 w-8 text-rose-500" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white">Link is invalid or incomplete</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-400">
            The password reset link you used is missing the required token or has expired. Please request a new one.
          </p>
        </div>
        <button
          onClick={() => router.push('/forgot-password')}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-8 py-3 font-medium text-white transition-all hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF7F] sm:w-auto"
        >
          Request new reset link
        </button>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="animate-in zoom-in space-y-6 text-center duration-500 fade-in">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#00FF7F]/30 bg-gradient-to-br from-[#00D094]/20 to-[#00FF7F]/20 shadow-[0_0_30px_rgba(0,255,127,0.15)]">
          <CheckCircle2 className="h-8 w-8 text-[#00FF7F]" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white">Password Updated</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-400">
            Your password has been successfully reset. You can now use your new password to sign in to your account.
          </p>
        </div>
        <button
          onClick={() => router.push('/login')}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00D094] to-[#00FF7F] px-8 py-3 font-semibold text-[#0A1128] transition-all hover:shadow-[0_0_20px_rgba(0,255,127,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF7F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1128]"
        >
          Go to Login <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="animate-in space-y-6 duration-500 fade-in" noValidate>
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-white">Set new password</h2>
        <p className="mt-2 text-sm text-slate-400">Please enter your new password below.</p>
      </div>

      {status === 'error' && (
        <div
          aria-live="polite"
          className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-400"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{errorMessage}</p>
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="new-password" className="block text-sm font-medium text-slate-300">
            New Password
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-white/10 bg-[#0A1128] px-4 py-3 pr-12 text-white transition-all placeholder:text-slate-500 focus:border-[#00FF7F] focus:outline-none focus:ring-1 focus:ring-[#00FF7F]"
              placeholder="Enter new password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF7F]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {password.length > 0 && (
          <div className="space-y-3 rounded-xl border border-white/5 bg-white/5 p-4">
            <div className="flex h-1.5 w-full gap-1">
              {[1, 2, 3, 4, 5].map((level) => {
                let bgColor = 'bg-slate-700';
                if (rulesMetCount >= level) {
                  if (rulesMetCount <= 2) bgColor = 'bg-rose-500';
                  else if (rulesMetCount <= 4) bgColor = 'bg-amber-400';
                  else bgColor = 'bg-[#00FF7F] shadow-[0_0_10px_rgba(0,255,127,0.5)]';
                }
                return <div key={level} className={`flex-1 rounded-full transition-all duration-300 ${bgColor}`} />;
              })}
            </div>

            <ul className="space-y-1.5 text-xs text-slate-400">
              {rules.map((rule) => (
                <li key={rule.id} className="flex items-center gap-2">
                  {rule.met ? (
                    <Check className="h-3.5 w-3.5 text-[#00FF7F]" />
                  ) : (
                    <div className="h-3.5 w-3.5 flex-shrink-0 rounded-full border border-slate-600" />
                  )}
                  <span className={rule.met ? 'text-slate-300' : ''}>{rule.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-300">
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className={`w-full rounded-xl border bg-[#0A1128] px-4 py-3 pr-12 text-white transition-all placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                confirmPassword.length > 0
                  ? passwordsMatch
                    ? 'border-[#00FF7F]/50 focus:border-[#00FF7F] focus:ring-[#00FF7F]'
                    : 'border-rose-500/50 focus:border-rose-500 focus:ring-rose-500'
                  : 'border-white/10 focus:border-[#00FF7F] focus:ring-[#00FF7F]'
              }`}
              placeholder="Confirm new password"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF7F]"
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          {confirmPassword.length > 0 && !passwordsMatch && (
            <p className="mt-1 flex items-center gap-1 text-xs text-rose-400" aria-live="polite">
              <X className="h-3 w-3" /> Passwords do not match
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={!isFormValid || status === 'submitting'}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00D094] to-[#00FF7F] px-8 py-3.5 font-semibold text-[#0A1128] transition-all hover:shadow-[0_0_20px_rgba(0,255,127,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF7F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1128] disabled:cursor-not-allowed disabled:grayscale disabled:opacity-50"
      >
        {status === 'submitting' ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" /> Updating...
          </>
        ) : (
          'Reset Password'
        )}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#070B14] p-4 selection:bg-[#00FF7F]/30 selection:text-white">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#00FF7F] opacity-[0.03] blur-[120px]" />

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/5 bg-[#0F172A] p-8 shadow-2xl">
        <div className="absolute left-0 right-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#00FF7F]/50 to-transparent" />

        <Suspense
          fallback={
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#00FF7F]" />
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}
