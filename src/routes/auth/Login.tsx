import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { login as loginApi, googleLogin as googleLoginApi } from '@/services/auth.service';
import type { LoginDto } from '@/types/auth.types';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { useAppDispatch } from '@/store/hooks';
import { setAuth } from '@/store/auth.slice';
import { ROUTES } from '@/constants/routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getApiErrorMessage } from '@/lib/utils';
import { emailSchema, phoneSchema } from '@/lib/validations';
import { roleHome } from '@/guards/AuthGuard';

const phoneLoginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const emailLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type PhoneLoginForm = z.infer<typeof phoneLoginSchema>;
type EmailLoginForm = z.infer<typeof emailLoginSchema>;

export default function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'phone' | 'email'>('phone');

  const phoneForm = useForm<PhoneLoginForm>({ resolver: zodResolver(phoneLoginSchema) });
  const emailForm = useForm<EmailLoginForm>({ resolver: zodResolver(emailLoginSchema) });

  const onAuthSuccess = (res: { user: any; accessToken: string; refreshToken: string }) => {
    dispatch(setAuth({ user: res.user, accessToken: res.accessToken, refreshToken: res.refreshToken }));
    toast.success('Welcome back!');
    const redirect = searchParams.get('redirect');
    navigate(redirect || roleHome(res.user.role));
  };

  const { mutate, isPending } = useMutation({
    mutationFn: loginApi,
    onSuccess: onAuthSuccess,
    onError: (err) => toast.error(getApiErrorMessage(err, 'Login failed')),
  });

  const { mutate: googleLogin, isPending: isGooglePending } = useMutation({
    mutationFn: googleLoginApi,
    onSuccess: onAuthSuccess,
    onError: (err) => toast.error(getApiErrorMessage(err, 'Google sign-in failed')),
  });

  const handleModeChange = (next: 'phone' | 'email') => {
    setMode(next);
    phoneForm.clearErrors();
    emailForm.clearErrors();
  };

  return (
    <div>
      <h2 className="text-xl font-semibold tracking-tight">Welcome back</h2>
      <p className="mt-1 text-sm text-muted-foreground">Sign in to your account to continue</p>

      <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
        <button
          type="button"
          onClick={() => handleModeChange('phone')}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            mode === 'phone' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Mobile number
        </button>
        <button
          type="button"
          onClick={() => handleModeChange('email')}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            mode === 'email' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Email
        </button>
      </div>

      {mode === 'phone' ? (
        <form
          onSubmit={phoneForm.handleSubmit((d) => {
            const payload: LoginDto = { phone: d.phone, password: d.password };
            mutate(payload);
          })}
          className="mt-5 space-y-4"
        >
          <div>
            <Label htmlFor="phone">Mobile number</Label>
            <Input
              id="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="9876543210"
              className="mt-1.5 h-10"
              {...phoneForm.register('phone')}
            />
            {phoneForm.formState.errors.phone && (
              <p className="mt-1 text-xs text-destructive">{phoneForm.formState.errors.phone.message}</p>
            )}
          </div>

          <PasswordField
            register={phoneForm.register('password')}
            error={phoneForm.formState.errors.password?.message}
            showPassword={showPassword}
            setShowPassword={setShowPassword}
          />

          <Button type="submit" size="lg" className="h-10 w-full" disabled={isPending || isGooglePending}>
            {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</> : 'Sign in'}
          </Button>
        </form>
      ) : (
        <form
          onSubmit={emailForm.handleSubmit((d) => {
            const payload: LoginDto = { email: d.email, password: d.password };
            mutate(payload);
          })}
          className="mt-5 space-y-4"
        >
          <div>
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              placeholder="you@example.com"
              className="mt-1.5 h-10"
              {...emailForm.register('email')}
            />
            {emailForm.formState.errors.email && (
              <p className="mt-1 text-xs text-destructive">{emailForm.formState.errors.email.message}</p>
            )}
          </div>

          <PasswordField
            register={emailForm.register('password')}
            error={emailForm.formState.errors.password?.message}
            showPassword={showPassword}
            setShowPassword={setShowPassword}
          />

          <Button type="submit" size="lg" className="h-10 w-full" disabled={isPending || isGooglePending}>
            {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</> : 'Sign in'}
          </Button>
        </form>
      )}

      <GoogleSignInButton
        mode="signin"
        disabled={isPending || isGooglePending}
        onCredential={(credential) => googleLogin(credential)}
      />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link to={ROUTES.signup} className="font-medium text-primary hover:underline">Sign up</Link>
      </p>
    </div>
  );
}

function PasswordField({
  register,
  error,
  showPassword,
  setShowPassword,
}: {
  register: UseFormRegisterReturn<'password'>;
  error?: string;
  showPassword: boolean;
  setShowPassword: (fn: (s: boolean) => boolean) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <Label htmlFor="password">Password</Label>
        <Link to={ROUTES.forgotPassword} className="text-xs font-medium text-primary hover:underline">
          Forgot password?
        </Link>
      </div>
      <div className="relative mt-1.5">
        <Input
          id="password"
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
          className="h-10 pr-10"
          {...register}
        />
        <button
          type="button"
          onClick={() => setShowPassword((s) => !s)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
