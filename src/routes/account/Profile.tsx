import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, Camera, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { SEO } from '@/components/common/SEO';
import { updateMe, changePassword, uploadProfileImage, resendVerification } from '@/services/auth.service';
import { usePhoneVerification } from '@/components/auth/PhoneVerificationDialog';
import { useAppDispatch } from '@/store/hooks';
import { updateUser } from '@/store/auth.slice';
import { useAuth } from '@/hooks/useAuth';
import { phoneSchema, passwordSchema } from '@/lib/validations';
import { getApiErrorMessage } from '@/lib/utils';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  phone: phoneSchema.optional().or(z.literal('')),
  email: z.string().trim().email('Enter a valid email address'),
});

const passwordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordFormSchema>;

export default function Profile() {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const { openVerification } = usePhoneVerification();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [phoneActionError, setPhoneActionError] = useState<string | null>(null);
  const [emailActionError, setEmailActionError] = useState<string | null>(null);

  const initials = user?.name?.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  const { register, handleSubmit, watch, formState: { errors } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', phone: user?.phone ?? '', email: user?.email ?? '' },
  });
  const enteredPhone = watch('phone')?.trim() ?? '';
  const enteredEmail = watch('email')?.trim() ?? '';
  const phoneChanged = Boolean(enteredPhone && enteredPhone !== (user?.phone ?? ''));
  const emailChanged = Boolean(enteredEmail && enteredEmail.toLowerCase() !== (user?.email ?? '').toLowerCase());

  const pwForm = useForm<PasswordForm>({ resolver: zodResolver(passwordFormSchema) });

  const { mutate: saveProfile, isPending: savingProfile } = useMutation({
    mutationFn: (d: ProfileForm) => updateMe({ name: d.name }),
    onSuccess: (u) => { dispatch(updateUser(u)); toast.success('Profile updated'); },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not update your profile')),
  });

  const { mutate: changeNumber, isPending: changingNumber } = useMutation({
    mutationFn: (value: string) => updateMe({ phone: value }),
    onSuccess: (updated) => {
      dispatch(updateUser(updated));
      toast.success('Mobile number updated. Verify it with the OTP sent to your new number.');
      openVerification({ phone: updated.phone || enteredPhone, send: true });
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Could not change your mobile number');
      setPhoneActionError(message);
      toast.error(message);
    },
  });

  const { mutate: changeEmail, isPending: changingEmail } = useMutation({
    mutationFn: (value: string) => updateMe({ email: value }),
    onSuccess: (updated) => {
      dispatch(updateUser(updated));
      toast.success('Email updated. We sent a verification link to your new email address.');
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Could not change your email address');
      setEmailActionError(message);
      toast.error(message);
    },
  });

  const { mutate: sendEmailVerification, isPending: sendingEmailVerification } = useMutation({
    mutationFn: resendVerification,
    onSuccess: () => toast.success('Verification email sent. Check your inbox.'),
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not send the verification email')),
  });

  const handleSendOtp = () => {
    setPhoneActionError(null);
    const parsed = phoneSchema.safeParse(user?.phone || enteredPhone);
    if (!parsed.success) {
      setPhoneActionError(parsed.error.issues[0]?.message ?? 'Enter a valid mobile number');
      return;
    }
    openVerification({ phone: parsed.data, send: true });
  };

  const handleChangeNumber = () => {
    setPhoneActionError(null);
    const parsed = phoneSchema.safeParse(enteredPhone);
    if (!parsed.success) {
      setPhoneActionError(parsed.error.issues[0]?.message ?? 'Enter a valid mobile number');
      return;
    }
    changeNumber(parsed.data);
  };

  const handleChangeEmail = () => {
    setEmailActionError(null);
    const parsed = z.string().trim().email('Enter a valid email address').safeParse(enteredEmail);
    if (!parsed.success) {
      setEmailActionError(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
      return;
    }
    changeEmail(parsed.data);
  };

  const { mutate: savePassword, isPending: savingPassword, reset: resetPw } = useMutation({
    mutationFn: (d: PasswordForm) => changePassword({ currentPassword: d.currentPassword, newPassword: d.newPassword }),
    onSuccess: () => { toast.success('Password changed'); resetPw(); },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not change your password')),
  });

  const onPickImage = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const u = await uploadProfileImage(file);
      dispatch(updateUser(u));
      toast.success('Photo updated');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not upload the image'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <SEO title="Profile" noindex />
      <div className="space-y-6">
        <h1 className="text-xl font-bold">Profile</h1>

        <Tabs defaultValue="details">
          <TabsList>
            <TabsTrigger value="details">Personal details</TabsTrigger>
            <TabsTrigger value="password">Change password</TabsTrigger>
          </TabsList>

          <TabsContent value="details">
        <Card>
          <CardHeader><CardTitle>Personal details</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Avatar className="h-16 w-16">
                  {user?.profileImage && <AvatarImage src={user.profileImage} alt={user.name} />}
                  <AvatarFallback className="bg-primary/10 text-lg font-semibold text-primary">{initials}</AvatarFallback>
                </Avatar>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Change photo"
                  className="absolute -bottom-1 -right-1 rounded-full bg-primary p-1.5 text-primary-foreground"
                >
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => { onPickImage(e.target.files?.[0]); e.target.value = ''; }}
                />
              </div>
              <div>
                <p className="text-sm font-medium">{user?.name}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
                {user?.emailVerified && (
                  <span className="mt-1 inline-flex items-center gap-1 text-xs text-green-600">
                    <ShieldCheck className="h-3.5 w-3.5" /> Email verified
                  </span>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit((d) => saveProfile(d))} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Full name</Label>
                <Input {...register('name')} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Mobile number</Label>
                <Input inputMode="numeric" {...register('phone')} />
                {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
                {phoneActionError && <p className="mt-1 text-xs text-destructive">{phoneActionError}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-muted-foreground">
                    {user?.phoneVerified ? 'Phone number verified.' : 'Phone number not verified.'}
                  </p>
                  <div className="flex items-center gap-2">
                    {phoneChanged ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleChangeNumber}
                        disabled={changingNumber || !phoneSchema.safeParse(enteredPhone).success}
                      >
                        {changingNumber ? <><Loader2 className="h-4 w-4 animate-spin" /> Changing...</> : 'Change number'}
                      </Button>
                    ) : !user?.phoneVerified && Boolean(user?.phone) ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleSendOtp}
                        disabled={changingNumber}
                      >
                        Send OTP
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" inputMode="email" {...register('email')} />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                {emailActionError && <p className="mt-1 text-xs text-destructive">{emailActionError}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-muted-foreground">
                    {user?.emailVerified ? 'Email address verified.' : 'Email address not verified.'}
                  </p>
                  <div className="flex items-center gap-2">
                    {emailChanged ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleChangeEmail}
                        disabled={changingEmail || !z.string().trim().email().safeParse(enteredEmail).success}
                      >
                        {changingEmail ? <><Loader2 className="h-4 w-4 animate-spin" /> Changing...</> : 'Change email'}
                      </Button>
                    ) : !user?.emailVerified && Boolean(user?.email) ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => sendEmailVerification()}
                        disabled={sendingEmailVerification}
                      >
                        {sendingEmailVerification ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending...</> : 'Send verification email'}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : 'Save changes'}
              </Button>
            </form>
          </CardContent>
        </Card>
          </TabsContent>

          <TabsContent value="password">
        <Card>
          <CardHeader><CardTitle>Change password</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={pwForm.handleSubmit((d) => savePassword(d))} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Current password</Label>
                <Input type="password" {...pwForm.register('currentPassword')} />
                {pwForm.formState.errors.currentPassword && <p className="text-xs text-destructive">{pwForm.formState.errors.currentPassword.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>New password</Label>
                <Input type="password" {...pwForm.register('newPassword')} />
                {pwForm.formState.errors.newPassword && <p className="text-xs text-destructive">{pwForm.formState.errors.newPassword.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Confirm new password</Label>
                <Input type="password" {...pwForm.register('confirmPassword')} />
                {pwForm.formState.errors.confirmPassword && <p className="text-xs text-destructive">{pwForm.formState.errors.confirmPassword.message}</p>}
              </div>
              <Button type="submit" disabled={savingPassword}>
                {savingPassword ? <><Loader2 className="h-4 w-4 animate-spin" /> Updating…</> : 'Update password'}
              </Button>
            </form>
          </CardContent>
        </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
