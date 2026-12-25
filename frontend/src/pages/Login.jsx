import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { extractApiError } from '../utils/format.js';
import BrandLogo from '../components/common/BrandLogo.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from      = location.state?.from || '/';
  const [serverErr, setServerErr] = useState('');

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async ({ emailOrPhone, password }) => {
    setServerErr('');
    try {
      await login(emailOrPhone, password);
      navigate(from, { replace: true });
    } catch (err) {
      setServerErr(extractApiError(err, 'Invalid credentials.'));
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <div className="mb-6 text-center">
        <div className="mb-3 flex justify-center">
          <BrandLogo size="lg" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Welcome back</h1>
        <p className="text-sm text-slate-500 mt-1">Sign in to continue planning</p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverErr && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 border border-rose-200">{serverErr}</p>
          )}
          <div>
            <label className="label">Email or Phone</label>
            <input
              className={`input ${errors.emailOrPhone ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
              placeholder="you@example.com"
              {...register('emailOrPhone', { required: 'Required' })}
            />
            {errors.emailOrPhone && <p className="field-error">{errors.emailOrPhone.message}</p>}
          </div>
          <div>
            <label className="label">Password</label>
            <input
              type="password"
              className={`input ${errors.password ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
              {...register('password', { required: 'Required' })}
            />
            {errors.password && <p className="field-error">{errors.password.message}</p>}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full"
          >
            {isSubmitting ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</>
            ) : (
              'Sign In'
            )}
          </button>
        </form>
      </div>

      <p className="mt-4 text-center text-sm text-slate-600">
        No account?{' '}
        <Link to="/signup" className="font-semibold text-brand-600 hover:underline">Create one</Link>
      </p>
    </div>
  );
}
