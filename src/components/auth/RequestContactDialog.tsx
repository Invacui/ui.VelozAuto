import { useEffect, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updateMyBuyRequestContact } from '@/services/buyRequest.service';
import { updateMySellRequestContact } from '@/services/sellRequest.service';
import { phoneSchema } from '@/lib/validations';
import { getApiErrorMessage } from '@/lib/utils';

interface RequestContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: 'buy' | 'sell';
  requestId: string;
  currentPhone: string;
  onUpdated?: () => void;
}

export function RequestContactDialog({
  open,
  onOpenChange,
  kind,
  requestId,
  currentPhone,
  onUpdated,
}: RequestContactDialogProps) {
  const [phone, setPhone] = useState(currentPhone);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPhone(currentPhone);
      setError(null);
    }
  }, [open, currentPhone]);

  const mutation = useMutation({
    mutationFn: async (value: string) => {
      if (kind === 'buy') {
        await updateMyBuyRequestContact(requestId, value);
      } else {
        await updateMySellRequestContact(requestId, value);
      }
    },
    onSuccess: () => {
      toast.success('Contact number updated');
      onUpdated?.();
      onOpenChange(false);
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Could not update the contact number');
      setError(message);
      toast.error(message);
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const result = phoneSchema.safeParse(phone.trim());
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Enter a valid mobile number');
      return;
    }
    mutation.mutate(result.data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update contact number</DialogTitle>
          <DialogDescription>
            We&apos;ll use this number to contact you about this {kind} request.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="request-contact-phone">Mobile number</Label>
            <div className="flex items-center gap-2">
              <span className="rounded-md border bg-muted px-2.5 py-2 text-sm text-muted-foreground">+91</span>
              <Input
                id="request-contact-phone"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(event) => setPhone(event.target.value.replace(/\D/g, ''))}
              />
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : 'Save number'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default RequestContactDialog;
