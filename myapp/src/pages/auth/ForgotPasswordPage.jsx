import { ArrowLeft, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { authAPI, extractErrorMessage } from '../../services/api';
import AuthLayout from './AuthLayout';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentResult, setSentResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await authAPI.forgotPassword({ email: email.trim() });
      setSentResult(res.data);
      toast.success('Reset instructions dispatched.', 'Check Your Email');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to initiate password reset.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout badge="Account Recovery">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/30">
        {!sentResult ? (
          <>
            <div className="mb-6">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Forgot your password?
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Enter your registered email address and we&apos;ll send you a secure 15-minute reset link.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                {error && <p className="mt-1.5 text-xs text-rose-500">{error}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 transition-all disabled:opacity-60"
              >
                {submitting ? <LoadingSpinner size="sm" label="Sending reset link..." /> : 'Send Reset Link'}
              </button>
            </form>
          </>
        ) : (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Reset Link Sent</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{sentResult.message}</p>

            {sentResult.devPreview?.resetToken && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-left text-xs space-y-2">
                <p className="font-semibold text-amber-700 dark:text-amber-300">
                  Development Mode Preview (SMTP not configured):
                </p>
                <p className="text-slate-600 dark:text-slate-300 break-all">
                  Token: <code className="font-mono">{sentResult.devPreview.resetToken}</code>
                </p>
                <Link
                  to={`/reset-password?token=${encodeURIComponent(sentResult.devPreview.resetToken)}`}
                  className="inline-block rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700"
                >
                  Open Reset Password Page &rarr;
                </Link>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
