import Link from 'next/link';

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#070B14] p-6 text-white">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0F172A] p-8 text-center">
        <h1 className="text-2xl font-semibold">Forgot Password</h1>
        <p className="mt-3 text-sm text-slate-300">
          This is a placeholder page. Add your forgot-password form here to request a reset email.
        </p>
        <Link
          href="/reset-password"
          className="mt-6 inline-block rounded-lg bg-[#00D094] px-4 py-2 font-semibold text-[#0A1128]"
        >
          Back to Reset
        </Link>
      </div>
    </main>
  );
}
