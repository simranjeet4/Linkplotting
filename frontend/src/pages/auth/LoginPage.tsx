import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, Navigate } from 'react-router-dom';
import { Zap, Lock, Mail, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { FormField } from '../../components/ui/FormField';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

type LoginFormData = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login, isLoggingIn, isAuthenticated } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: true,
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = (data: LoginFormData) => {
    login({
      email: data.email,
      password: data.password,
      rememberMe: data.rememberMe,
    });
  };

  const fillDemoCredentials = () => {
    setValue('email', 'admin@linkplotting.demo', { shouldValidate: true });
    setValue('password', 'Demo@123456', { shouldValidate: true });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-900/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-indigo-400 text-white shadow-xl shadow-indigo-600/30 mb-4">
            <Zap className="w-8 h-8 fill-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Softdeviser LinkPlotting
          </h1>
          <p className="text-xs text-text-secondary mt-1 font-medium tracking-wide uppercase">
            Autonomous AI SEO & Backlink Intelligence
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl bg-surface-card border border-white/10 p-8 shadow-2xl backdrop-blur-xl">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-text-primary">
              Sign in to your account
            </h2>
            <p className="text-xs text-text-secondary mt-1">
              Enter your credentials below to access your campaigns
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Email address" error={errors.email?.message} required>
              <div className="relative">
                <Mail className="w-4 h-4 text-text-secondary absolute left-3 top-3 pointer-events-none" />
                <input
                  type="email"
                  {...register('email')}
                  placeholder="name@company.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-surface text-sm text-text-primary placeholder:text-text-secondary/50 rounded-lg border border-white/10 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                />
              </div>
            </FormField>

            <FormField label="Password" error={errors.password?.message} required>
              <div className="relative">
                <Lock className="w-4 h-4 text-text-secondary absolute left-3 top-3 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2.5 bg-surface text-sm text-text-primary placeholder:text-text-secondary/50 rounded-lg border border-white/10 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-text-secondary hover:text-text-primary"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </FormField>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-text-secondary hover:text-text-primary">
                <input
                  type="checkbox"
                  {...register('rememberMe')}
                  className="w-4 h-4 rounded border-white/20 bg-surface checked:bg-accent focus:ring-accent"
                />
                <span>Remember me</span>
              </label>

              <span className="text-accent hover:underline cursor-pointer">
                Forgot password?
              </span>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-2.5 px-4 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isLoggingIn && <LoadingSpinner size="sm" />}
              <span>Sign In</span>
            </button>
          </form>

          {/* Demo Credentials Box */}
          <div className="mt-6 p-3.5 rounded-xl bg-accent/5 border border-accent/20 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Demo Credentials</span>
              </div>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 underline"
              >
                Auto-fill
              </button>
            </div>
            <div className="text-[11px] font-mono text-text-secondary space-y-0.5">
              <p>Email: <strong className="text-text-primary">admin@linkplotting.demo</strong></p>
              <p>Password: <strong className="text-text-primary">Demo@123456</strong></p>
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-text-secondary">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-accent hover:underline">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
