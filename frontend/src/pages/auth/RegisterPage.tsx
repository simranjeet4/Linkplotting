import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, Navigate } from 'react-router-dom';
import { Zap, User, Mail, Lock, Building } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { FormField } from '../../components/ui/FormField';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

const registerSchema = z
  .object({
    firstName: z.string().min(2, 'First name is required'),
    lastName: z.string().min(2, 'Last name is required'),
    email: z.string().email('Please enter a valid email address'),
    organizationName: z.string().min(2, 'Organization name is required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
    agreeToTerms: z.boolean().refine((val) => val === true, {
      message: 'You must agree to the Terms and Privacy Policy',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerUser, isRegistering, isAuthenticated } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      organizationName: '',
      password: '',
      confirmPassword: '',
      agreeToTerms: false,
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = (data: RegisterFormData) => {
    registerUser({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      organizationName: data.organizationName,
      password: data.password,
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="w-full max-w-lg">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white shadow-xl shadow-indigo-600/30 mb-3">
            <Zap className="w-6 h-6 fill-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">
            Create your LinkPlotting account
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Start autonomous backlink discovery & outreach in minutes
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl bg-surface-card border border-white/10 p-8 shadow-2xl backdrop-blur-xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="First Name" error={errors.firstName?.message} required>
                <div className="relative">
                  <User className="w-4 h-4 text-text-secondary absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    {...register('firstName')}
                    placeholder="Jane"
                    className="w-full pl-9 pr-3 py-2 bg-surface text-sm text-text-primary placeholder:text-text-secondary/50 rounded-lg border border-white/10 focus:outline-none focus:border-accent"
                  />
                </div>
              </FormField>

              <FormField label="Last Name" error={errors.lastName?.message} required>
                <input
                  type="text"
                  {...register('lastName')}
                  placeholder="Doe"
                  className="w-full px-3 py-2 bg-surface text-sm text-text-primary placeholder:text-text-secondary/50 rounded-lg border border-white/10 focus:outline-none focus:border-accent"
                />
              </FormField>
            </div>

            <FormField label="Work Email" error={errors.email?.message} required>
              <div className="relative">
                <Mail className="w-4 h-4 text-text-secondary absolute left-3 top-3 pointer-events-none" />
                <input
                  type="email"
                  {...register('email')}
                  placeholder="jane@agency.com"
                  className="w-full pl-9 pr-3 py-2 bg-surface text-sm text-text-primary placeholder:text-text-secondary/50 rounded-lg border border-white/10 focus:outline-none focus:border-accent"
                />
              </div>
            </FormField>

            <FormField label="Organization / Agency Name" error={errors.organizationName?.message} required>
              <div className="relative">
                <Building className="w-4 h-4 text-text-secondary absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  {...register('organizationName')}
                  placeholder="Acme Growth Agency"
                  className="w-full pl-9 pr-3 py-2 bg-surface text-sm text-text-primary placeholder:text-text-secondary/50 rounded-lg border border-white/10 focus:outline-none focus:border-accent"
                />
              </div>
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Password" error={errors.password?.message} required>
                <div className="relative">
                  <Lock className="w-4 h-4 text-text-secondary absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="password"
                    {...register('password')}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 bg-surface text-sm text-text-primary placeholder:text-text-secondary/50 rounded-lg border border-white/10 focus:outline-none focus:border-accent"
                  />
                </div>
              </FormField>

              <FormField label="Confirm Password" error={errors.confirmPassword?.message} required>
                <input
                  type="password"
                  {...register('confirmPassword')}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-surface text-sm text-text-primary placeholder:text-text-secondary/50 rounded-lg border border-white/10 focus:outline-none focus:border-accent"
                />
              </FormField>
            </div>

            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-text-secondary">
                <input
                  type="checkbox"
                  {...register('agreeToTerms')}
                  className="w-4 h-4 rounded border-white/20 bg-surface checked:bg-accent focus:ring-accent mt-0.5"
                />
                <span>
                  I agree to the Softdeviser LinkPlotting Terms of Service and Privacy Policy
                </span>
              </label>
              {errors.agreeToTerms && (
                <p className="text-xs text-rose-400 mt-1">{errors.agreeToTerms.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isRegistering}
              className="w-full py-2.5 px-4 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isRegistering && <LoadingSpinner size="sm" />}
              <span>Create Account</span>
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-text-secondary">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-accent hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
