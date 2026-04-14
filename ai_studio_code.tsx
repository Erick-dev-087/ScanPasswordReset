'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Eye, EyeOff, Check, X, AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';

// --- Types & API Helper ---

interface ApiErrorResponse {
  message?: string;
  error?: string;
}

/**
 * Helper function to handle the API request
 */
async function resetPasswordApi(token: string, newPassword: string, confirmPassword: string) {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!baseUrl) throw new Error('API Base URL is not configured.');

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
    if (response.status === 400 || response.status === 401 || response.status === 403) {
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

// --- Main Form Component ---

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // State
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [status, setStatus] = useState<'initializing' | 'invalid_link' | 'idle' | 'submitting' | 'success' | 'error'>('initializing');
  const [errorMessage, setErrorMessage] = useState('');

  // Extract and secure token on mount
  useEffect(() => {
    const urlToken = searchParams.get('token');
    
    if (urlToken) {
      setToken(urlToken);
      setStatus('idle');
      // Security: Remove token from visible URL history to prevent shoulder surfing / accidental sharing
      window.history.replaceState(null, '', '/reset-password');
    } else {
      setStatus('invalid_link');
    }
  }, [searchParams]);

  // Validation Rules
  const rules = [
    { id: 'length', label: 'Minimum 8 characters', met: password.length >= 8 },
    { id: 'uppercase', label: 'At least one uppercase letter', met: /[A-Z]/.test(password) },
    { id: 'lowercase', label: 'At least one lowercase letter', met: /[a-z]/.test(password) },
    { id: 'number', label: 'At least one number', met: /[0-9]/.test(password) },
    { id: 'special', label: 'At least one special character', met: /[^A-Za-z0-9]/.test(password) },
  ];

  const rulesMetCount = rules.filter((r) => r.met).length;
  const isPasswordValid = rulesMetCount === rules.length;
  const passwordsMatch = password === confirmPassword && password.length > 0;
  const isFormValid = isPasswordValid && passwordsMatch;

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || !token) return;

    setStatus('submitting');
    setErrorMessage('');

    try {
      await resetPasswordApi(token, password, confirmPassword);
      setStatus('success');
    } catch (error: any) {
      // Handle network errors (Failed to fetch) vs API errors
      if (error.message.includes('Failed to fetch')) {
        setErrorMessage('Network connection failed. Please check your internet and try again.');
      } else {
        setErrorMessage(error.message);
      }
      setStatus('error');
    }
  };

  // UI States
  if (status === 'initializing') {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 text-[#00FF7F] animate-spin" />
      </div>
    );
  }

  if (status === 'invalid_link') {
    return (
      <div className="text-center space-y-6 animate-in fade-in zoom-in duration-500">
        <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto border border-white/10 shadow-[0_0_30px_rgba(255,255,255,0.05)]">
          <AlertCircle className="w-8 h-8 text-rose-500" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">Link is invalid or incomplete</h2>
          <p className="text-slate-400 mt-2 text-sm leading-relaxed max-w-sm mx-auto">
            The password reset link you used is missing the required token or has expired. Please request a new one.
          </p>
        </div>
        <button
          onClick={() => router.push('/forgot-password')}
          className="w-full sm:w-auto px-8 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF7F]"
        >
          Request new reset link
        </button>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="text-center space-y-6 animate-in fade-in zoom-in duration-500">
        <div className="w-16 h-16 bg-gradient-to-br from-[#00D094]/20 to-[#00FF7F]/20 rounded-2xl flex items-center justify-center mx-auto border border-[#00FF7F]/30 shadow-[0_0_30px_rgba(0,255,127,0.15)]">
          <CheckCircle2 className="w-8 h-8 text-[#00FF7F]" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-white tracking-tight">Password Updated</h2>
          <p className="text-slate-400 mt-2 text-sm leading-relaxed max-w-sm mx-auto">
            Your password has been successfully reset. You can now use your new password to sign in to your account.
          </p>
        </div>
        <button
          onClick={() => router.push('/login')}
          className="w-full flex items-center justify-center gap-2 px-8 py-3 bg-gradient-to-r from-[#00D094] to-[#00FF7F] text-[#0A1128] rounded-xl font-semibold hover:shadow-[0_0_20px_rgba(0,255,127,0.3)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1128] focus-visible:ring-[#00FF7F]"
        >
          Go to Login <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in duration-500" noValidate>
      <div>
        <h2 className="text-2xl font-semibold text-white tracking-tight">Set new password</h2>
        <p className="text-slate-400 mt-2 text-sm">Please enter your new password below.</p>
      </div>

      {status === 'error' && (
        <div 
          aria-live="polite" 
          className="flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>{errorMessage}</p>
        </div>
      )}

      <div className="space-y-4">
        {/* New Password Input */}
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
              className="w-full px-4 py-3 bg-[#0A1128] border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-[#00FF7F] focus:ring-1 focus:ring-[#00FF7F] transition-all pr-12"
              placeholder="Enter new password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF7F] rounded-md"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Strength Indicator & Rules */}
        {password.length > 0 && (
          <div className="space-y-3 p-4 rounded-xl bg-white/5 border border-white/5">
            <div className="flex gap-1 h-1.5 w-full">
              {[1, 2, 3, 4, 5].map((level) => {
                let bgColor = 'bg-slate-700';
                if (rulesMetCount >= level) {
                  if (rulesMetCount <= 2) bgColor = 'bg-rose-500';
                  else if (rulesMetCount <= 4) bgColor = 'bg-amber-400';
                  else bgColor = 'bg-[#00FF7F] shadow-[0_0_10px_rgba(0,255,127,0.5)]';
                }
                return (
                  <div key={level} className={`flex-1 rounded-full transition-all duration-300 ${bgColor}`} />
                );
              })}
            </div>
            
            <ul className="space-y-1.5 text-xs text-slate-400">
              {rules.map((rule) => (
                <li key={rule.id} className="flex items-center gap-2">
                  {rule.met ? (
                    <Check className="w-3.5 h-3.5 text-[#00FF7F]" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded-full border border-slate-600 flex-shrink-0" />
                  )}
                  <span className={rule.met ? 'text-slate-300' : ''}>{rule.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Confirm Password Input */}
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
              className={`w-full px-4 py-3 bg-[#0A1128] border rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all pr-12 ${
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
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00FF7F] rounded-md"
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          {confirmPassword.length > 0 && !passwordsMatch && (
            <p className="text-xs text-rose-400 mt-1 flex items-center gap-1" aria-live="polite">
              <X className="w-3 h-3" /> Passwords do not match
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={!isFormValid || status === 'submitting'}
        className="w-full flex items-center justify-center gap-2 px-8 py-3.5 bg-gradient-to-r from-[#00D094] to-[#00FF7F] text-[#0A1128] rounded-xl font-semibold transition-all hover:shadow-[0_0_20px_rgba(0,255,127,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1128] focus-visible:ring-[#00FF7F] disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed"
      >
        {status === 'submitting' ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" /> Updating...
          </>
        ) : (
          'Reset Password'
        )}
      </button>
    </form>
  );
}

// --- Page Wrapper ---
// Wraps the client component in Suspense to prevent Next.js from de-opting the entire route

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen bg-[#070B14] flex items-center justify-center p-4 selection:bg-[#00FF7F]/30 selection:text-white">
      {/* Decorative background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#00FF7F] opacity-[0.03] rounded-full blur-[120px] pointer-events-none" />
      
      <div className="relative w-full max-w-md bg-[#0F172A] p-8 rounded-3xl border border-white/5 shadow-2xl overflow-hidden">
        {/* Subtle top border gradient */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#00FF7F]/50 to-transparent" />
        
        <Suspense fallback={
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 text-[#00FF7F] animate-spin" />
          </div>
        }>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}