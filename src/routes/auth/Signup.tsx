import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { register as registerApi, googleLogin as googleLoginApi, sendPhoneOtp, verifyPhoneOtp } from '@/services/auth.service';
import { usePhoneVerification, rememberPhoneOtp, clearPhoneOtp } from '@/components/auth/PhoneVerificationDialog';
import type { RegisterDto } from '@/types/auth.types';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { useAppDispatch } from '@/store/hooks';
import { setAuth, updateUser } from '@/store/auth.slice';
import { ROUTES } from '@/constants/routes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { phoneSchema } from '@/lib/validations';
import { getApiErrorMessage } from '@/lib/utils';
import { roleHome } from '@/guards/AuthGuard';

const INITIAL_RESEND_DELAY = 30;
const MAX_RESEND_DELAY = 600;

const signupSchema = z
  .object({
    name: z.string().trim().min(2, 'Name is required'),
    email: z.string().trim().email('Enter a valid email address'),
    phone: phoneSchema,
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type SignupForm = z.infer<typeof signupSchema>;

export default function Signup() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { openVerification, suppressAutoOpen } = usePhoneVerification();
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [resendAttempt, setResendAttempt] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>({ resolver: zodResolver(signupSchema) });

  const { mutate: sendOtp, isPending: isSendPending } = useMutation({
    mutationFn: (phone: string) => sendPhoneOtp(phone),
    onSuccess: (result, phone) => {
      if (!result.sent) {
        const message = 'WhatsApp could not deliver the verification code. Please try again.';
        setOtpError(message);
        setResendSeconds(0);
        toast.error(message);
        return;
      }
      rememberPhoneOtp(phone);
      setOtpPhone(phone);
      setOtpError(null);
      setResendSeconds(INITIAL_RESEND_DELAY);
      setResendAttempt(0);
      toast.success('Verification code sent to your mobile number.');
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Could not send verification code');
      setOtpError(message);
      setResendSeconds(0);
      toast.error(message);
    },
  });

  const { mutate: verifyOtp, isPending: isVerifyPending } = useMutation({
    mutationFn: (code: string) => verifyPhoneOtp(code),
    onSuccess: (updatedUser) => {
      clearPhoneOtp();
      dispatch(updateUser(updatedUser));
      toast.success('Mobile number verified!');
      const redirect = searchParams.get('redirect');
      navigate(redirect || roleHome(updatedUser.role));
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Invalid or expired verification code');
      setOtpError(message);
      toast.error(message);
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: registerApi,
    onSuccess: (res, dto) => {
      suppressAutoOpen(res.user.id);
      dispatch(setAuth({ user: res.user, accessToken: res.accessToken, refreshToken: res.refreshToken }));
      toast.success('Account created successfully!');
      sendOtp(res.user.phone || dto.phone);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Sign up failed')),
  });

  const { mutate: googleLogin, isPending: isGooglePending } = useMutation({
    mutationFn: googleLoginApi,
    onSuccess: (res) => {
      dispatch(setAuth({ user: res.user, accessToken: res.accessToken, refreshToken: res.refreshToken }));
      toast.success('Signed in with Google!');
      if (res.user.phone && !res.user.phoneVerified) {
        openVerification({ phone: res.user.phone, send: true });
      } else if (!res.user.phone) {
        openVerification({ send: false });
      }
      const redirect = searchParams.get('redirect');
      navigate(redirect || roleHome(res.user.role));
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Google sign-up failed')),
  });

  const resendTimerActive = resendSeconds > 0;

  useEffect(() => {
    if (!resendTimerActive) return;
    const timer = window.setInterval(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [resendTimerActive]);

  const onSubmit = (d: SignupForm) => {
    const { confirmPassword: _omit, ...dto } = d;
    mutate(dto as RegisterDto);
  };

  const handleResend = () => {
    if (resendSeconds > 0 || isSendPending || !otpPhone) return;
    const nextAttempt = resendAttempt + 1;
    sendOtp(otpPhone, {
      onSuccess: (result) => {
        if (!result.sent) return;
        setResendAttempt(nextAttempt);
        setResendSeconds(Math.min(INITIAL_RESEND_DELAY * 2 ** nextAttempt, MAX_RESEND_DELAY));
      },
    });
  };

  return (
    <div>
      <h2 className="text-xl font-semibold tracking-tight">Create an account</h2>
      <p className="mt-1 text-sm text-muted-foreground">Buy and sell used vehicles with confidence</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <div>
          <Label htmlFor="phone">Mobile number</Label>
          <Input id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="9876543210" className="mt-1.5 h-10" {...register('phone')} />
          {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p>}
        </div>

        <div>
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" className="mt-1.5 h-10" {...register('email')} />
          {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div>
          <Label htmlFor="name">Full name</Label>
          <Input id="name" placeholder="Priya Sharma" className="mt-1.5 h-10" {...register('name')} />
          {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <div className="relative mt-1.5">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              className="h-10 pr-10"
              {...register('password')}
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
          {errors.password && <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>}
        </div>

        <div>
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            className="mt-1.5 h-10"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && <p className="mt-1 text-xs text-destructive">{errors.confirmPassword.message}</p>}
        </div>

        <Button type="submit" size="lg" className="h-10 w-full" disabled={isPending || isGooglePending || Boolean(otpPhone)}>
          {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</> : 'Create account'}
        </Button>
      </form>

      {(otpPhone || otpError || isSendPending) && (
        <div className="mt-5 rounded-lg border bg-muted/40 p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">Verify your mobile number</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            We sent a 6-digit code via WhatsApp to +91 {otpPhone || 'your mobile number'}. Enter it below to finish signing up.
          </p>

          {isSendPending && (
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending code…
            </p>
          )}

          {otpError && (
            <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">{otpError}</p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (otpCode.trim().length === 6) verifyOtp(otpCode.trim());
            }}
            className="mt-3 flex gap-2"
          >
            <Input
              aria-label="Verification code"
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit code"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={isVerifyPending}
              className="h-10 flex-1"
            />
            <Button type="submit" size="lg" className="h-10" disabled={isVerifyPending || otpCode.trim().length !== 6}>
              {isVerifyPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify'}
            </Button>
          </form>

          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {resendSeconds > 0 ? `Resend available in ${resendSeconds}s` : 'Didn’t receive the code?'}
            </span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendSeconds > 0 || isSendPending || !otpPhone}
              className="font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
            >
              Resend code
            </button>
          </div>
        </div>
      )}

      <GoogleSignInButton
        mode="signup"
        disabled={isPending || isGooglePending}
        onCredential={(credential) => googleLogin(credential)}
      />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link to={ROUTES.login} className="font-medium text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
