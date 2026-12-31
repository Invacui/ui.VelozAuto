import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useAppDispatch } from '@/store/hooks';
import { updateUser } from '@/store/auth.slice';
import { useAuth } from '@/hooks/useAuth';
import { sendPhoneOtp, verifyPhoneOtp } from '@/services/auth.service';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { phoneSchema } from '@/lib/validations';
import { getApiErrorMessage } from '@/lib/utils';

interface OpenVerificationOptions {
  phone?: string;
  send?: boolean;
}

interface PendingOtp {
  phone: string;
  requestedAt: number;
}

const OTP_STORAGE_KEY = 'vm-phone-otp-pending';
const OTP_COOLDOWN_SECONDS = 60;
const OTP_TTL_SECONDS = 5 * 60;

const readPendingOtp = (): PendingOtp | null => {
  try {
    const raw = sessionStorage.getItem(OTP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingOtp;
    if (!parsed?.phone || typeof parsed.requestedAt !== 'number') return null;
    if (Date.now() - parsed.requestedAt > OTP_TTL_SECONDS * 1000) {
      sessionStorage.removeItem(OTP_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const rememberPhoneOtp = (phone: string): void => {
  savePendingOtp({ phone, requestedAt: Date.now() });
};

export const clearPhoneOtp = (): void => {
  savePendingOtp(null);
};

const savePendingOtp = (pending: PendingOtp | null): void => {
  try {
    if (pending) sessionStorage.setItem(OTP_STORAGE_KEY, JSON.stringify(pending));
    else sessionStorage.removeItem(OTP_STORAGE_KEY);
  } catch {
    return;
  }
};

const remainingCooldown = (requestedAt: number): number =>
  Math.max(0, Math.ceil(OTP_COOLDOWN_SECONDS - (Date.now() - requestedAt) / 1000));

interface PhoneVerificationContextValue {
  openVerification: (options?: OpenVerificationOptions) => void;
  suppressAutoOpen: (userId?: string) => void;
}

const PhoneVerificationContext = createContext<PhoneVerificationContextValue | null>(null);

export const usePhoneVerification = (): PhoneVerificationContextValue => {
  const context = useContext(PhoneVerificationContext);
  if (!context) {
    throw new Error('usePhoneVerification must be used within PhoneVerificationProvider');
  }
  return context;
};

export function PhoneVerificationProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(() => readPendingOtp()?.phone ?? user?.phone ?? '');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>(() => (readPendingOtp() ? 'code' : 'phone'));
  const [cooldown, setCooldown] = useState(() => {
    const pending = readPendingOtp();
    return pending ? remainingCooldown(pending.requestedAt) : 0;
  });
  const [error, setError] = useState<string | null>(null);
  const autoOpenedFor = useRef<string | null>(null);

  const verificationEnabled = import.meta.env.APP_PHONE_VERIFICATION_ENABLED !== 'false';

  const { mutate: sendOtp, isPending: sendingOtp } = useMutation({
    mutationFn: (value?: string) => sendPhoneOtp(value),
    onSuccess: (result) => {
      setError(null);
      if (result.alreadyVerified && user) {
        dispatch(updateUser({ ...user, phone: result.phone, phoneVerified: true }));
        toast.success('Your phone number is already verified.');
        setOpen(false);
        return;
      }

      if (user && (user.phone !== result.phone || user.phoneVerified)) {
        dispatch(updateUser({ ...user, phone: result.phone, phoneVerified: false }));
      }
      setPhone(result.phone);

      if (!result.sent) {
        const message = 'WhatsApp could not deliver the verification code. Please try again.';
        setError(message);
        toast.error(message);
        return;
      }

      const pending = { phone: result.phone, requestedAt: Date.now() };
      savePendingOtp(pending);
      setCooldown(OTP_COOLDOWN_SECONDS);
      setStep('code');
      setCode('');
      toast.success(`Verification code sent to +91 ${result.phone}`);
    },
    onError: (err) => {
      const status = (err as any)?.response?.status;
      const existing = status === 429 ? readPendingOtp() : null;
      if (existing) {
        setPhone(existing.phone);
        setCooldown(remainingCooldown(existing.requestedAt));
        setError(null);
        setStep('code');
        toast.info('A verification code was already sent. Enter it below.');
        return;
      }
      const message = getApiErrorMessage(err, 'Could not send the verification code');
      setError(message);
      toast.error(message);
    },
  });

  const { mutate: verifyOtp, isPending: verifyingOtp } = useMutation({
    mutationFn: (value: string) => verifyPhoneOtp(value),
    onSuccess: (updatedUser) => {
      savePendingOtp(null);
      setCooldown(0);
      setError(null);
      dispatch(updateUser(updatedUser));
      toast.success('Phone number verified successfully.');
      setOpen(false);
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Could not verify the code');
      setError(message);
      toast.error(message);
    },
  });

  const suppressAutoOpen = useCallback(
    (userId?: string) => {
      autoOpenedFor.current = userId ?? user?.id ?? null;
    },
    [user?.id],
  );

  const openVerification = useCallback(
    (options: OpenVerificationOptions = {}) => {
      suppressAutoOpen();
      setOpen(true);
      setError(null);
      setCode('');
      const targetPhone = options.phone ?? phone;
      if (options.phone) setPhone(options.phone);
      const existing = readPendingOtp();
      if (existing && existing.phone === targetPhone) {
        setPhone(existing.phone);
        setCooldown(remainingCooldown(existing.requestedAt));
        setStep('code');
        toast.info('Enter the verification code we sent to your WhatsApp.');
        return;
      }
      setStep('phone');
      if (options.send) sendOtp(targetPhone);
    },
    [phone, sendOtp, suppressAutoOpen],
  );

  useEffect(() => {
    if (!verificationEnabled || !isAuthenticated || user?.role !== 'USER' || user.phoneVerified) {
      autoOpenedFor.current = null;
      if (user?.phoneVerified) {
        savePendingOtp(null);
        setCooldown(0);
      }
      return;
    }
    if (autoOpenedFor.current === user.id) return;
    autoOpenedFor.current = user.id;
    const existing = readPendingOtp();
    if (existing) {
      setPhone(existing.phone);
      setCooldown(remainingCooldown(existing.requestedAt));
      setStep('code');
    } else {
      setPhone(user.phone ?? '');
      setStep('phone');
    }
    setCode('');
    setError(null);
    setOpen(true);
  }, [verificationEnabled, isAuthenticated, user?.id, user?.phone, user?.phoneVerified, user?.role]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const isPending = sendingOtp || verifyingOtp;
  const phoneResult = phoneSchema.safeParse(phone.trim());
  const phoneError = phone.trim() && !phoneResult.success ? phoneResult.error.issues[0]?.message : null;

  const handleSend = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!phoneResult.success) {
      setError(phoneResult.error.issues[0]?.message ?? 'Enter a valid mobile number');
      return;
    }
    sendOtp(phone.trim());
  };

  const handleVerify = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from WhatsApp');
      return;
    }
    verifyOtp(code);
  };

  return (
    <PhoneVerificationContext.Provider value={{ openVerification, suppressAutoOpen }}>
      {children}
      <Dialog open={open && Boolean(user && user.role === 'USER')} onOpenChange={() => {}}>
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-md"
          onEscapeKeyDown={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <DialogTitle className="text-base font-semibold">Verify your mobile number</DialogTitle>
            <DialogDescription>
              {step === 'phone'
                ? 'We use your number only for request updates and account security. Verify it to continue.'
                : `Enter the 6-digit code we sent to +91 ${phone} on WhatsApp.`}
            </DialogDescription>
          </DialogHeader>

          {step === 'phone' ? (
            <form onSubmit={handleSend} className="space-y-4">
              <div>
                <Label htmlFor="verify-phone">Mobile number</Label>
                <Input
                  id="verify-phone"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="9876543210"
                  className="mt-1.5 h-10"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value.replace(/[^\d+]/g, '').slice(0, 13))}
                  disabled={isPending}
                />
                {phoneError && <p className="mt-1 text-xs text-destructive">{phoneError}</p>}
              </div>

              {error && <p className="text-xs text-destructive">{error}</p>}

              <Button type="submit" size="lg" className="h-10 w-full" disabled={isPending}>
                {sendingOtp ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Sending code...</>
                ) : (
                  'Send verification code'
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <Label htmlFor="verify-code">Verification code</Label>
                <Input
                  id="verify-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  maxLength={6}
                  placeholder="123456"
                  className="mt-1.5 h-10 text-center text-lg tracking-[0.4em]"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  disabled={isPending}
                />
              </div>

              {error && <p className="text-xs text-destructive">{error}</p>}

              <Button type="submit" size="lg" className="h-10 w-full" disabled={isPending || code.length !== 6}>
                {verifyingOtp ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Verifying...</>
                ) : (
                  'Verify number'
                )}
              </Button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  className="font-medium text-primary hover:underline"
                  onClick={() => {
                    setStep('phone');
                    setCode('');
                    setError(null);
                  }}
                  disabled={isPending}
                >
                  Change number
                </button>
                <button
                  type="button"
                  className="font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
                  onClick={() => sendOtp(phone.trim())}
                  disabled={isPending || cooldown > 0}
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                </button>
              </div>
            </form>
          )}

          <button
            type="button"
            onClick={() => {
              savePendingOtp(null);
              setCooldown(0);
              logout();
            }}
            className="text-center text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            Sign out
          </button>
        </DialogContent>
      </Dialog>
    </PhoneVerificationContext.Provider>
  );
}

export default PhoneVerificationProvider;
