import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Compass, Loader2 } from 'lucide-react';

export default function Signup() {
  const { signup } = useAuth();
  const navigate   = useNavigate();
  const [serverErr, setServerErr] = useState('');

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async ({ name, email, phone, password }) => {
    setServerErr('');
    if (!email?.trim() && !phone?.trim()) {
      setServerErr('Provide at least an email or a phone number.');
      return;
    }
    try {
      const payload = { name, password };
      if (email?.trim())  payload.email = email.trim();
      if (phone?.trim())  payload.phone = phone.trim();
      await signup(payload);
      navigate('/');
    } catch (err) {
      const data = err.response?.data;
      const fieldErrors = data?.errors?.map((e) => e.msg).join(' ');
      setServerErr(fieldErrors || data?.message || 'Signup failed. Try again.');
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 shadow-md">
          <Compass className="h-6 w-6 text-white" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Create account</h1>
        <p className="text-sm text-slate-500 mt-1">Start planning your next trip</p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverErr && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 border border-rose-200">{serverErr}</p>
          )}

          <div>
            <label className="label">Full Name</label>
            <input
              className={`input ${errors.name ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
              placeholder="Your Name"
              {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'At least 2 characters' } })}
            />
            {errors.name && <p className="field-error">{errors.name.message}</p>}
          </div>

          <div>
            <label className="label">
              Email <span className="font-normal text-slate-400">(or phone below)</span>
            </label>
            <input type="email" className="input" placeholder="you@example.com" {...register('email')} />
          </div>

          <div>
            <label className="label">
              Phone <span className="font-normal text-slate-400">(or email above)</span>
            </label>
            <input className="input" placeholder="+91XXXXXXXXXX" {...register('phone')} />
          </div>

          <div>
            <label className="label">Password</label>
            <input
              type="password"
              className={`input ${errors.password ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
              {...register('password', {
                required: 'Required',
                minLength: { value: 8, message: 'At least 8 characters' },
              })}
            />
            {errors.password && <p className="field-error">{errors.password.message}</p>}
          </div>

          <div>
            <label className="label">Confirm Password</label>
            <input
              type="password"
              className={`input ${errors.confirmPassword ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
              {...register('confirmPassword', {
                required: 'Required',
                validate: (v) => v === watch('password') || 'Passwords do not match',
              })}
            />
            {errors.confirmPassword && <p className="field-error">{errors.confirmPassword.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full"
          >
            {isSubmitting ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</>
            ) : (
              'Create Account'
            )}
          </button>
        </form>
      </div>

      <p className="mt-4 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
