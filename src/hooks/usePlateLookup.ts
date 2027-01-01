import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { registrationNumberSchema } from '@/lib/validations';

export function parsePlate(value: string) {
  return registrationNumberSchema.safeParse(value.toUpperCase().replace(/[\s-]+/g, ''));
}

export function lookupUrl(path: string, plate: string | null) {
  return plate ? path + '?' + new URLSearchParams({ plate }) : path;
}

export function usePlateLookup() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('plate') ?? '';
  const parsed = parsePlate(raw);
  const plate = parsed.success ? parsed.data : null;
  const initialError = raw && !parsed.success ? parsed.error.issues[0].message : null;
  const [input, setInput] = useState(plate ?? raw);
  const [validationError, setValidationError] = useState(initialError);

  useEffect(() => {
    setInput(plate ?? raw);
    setValidationError(initialError);
  }, [plate, raw, initialError]);

  function clearPlate() {
    setInput('');
    setValidationError(null);
    if (params.has('plate')) {
      const next = new URLSearchParams(params);
      next.delete('plate');
      setParams(next);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parsePlate(input);
    if (!result.success) {
      setValidationError(result.error.issues[0].message);
      return;
    }
    setInput(result.data);
    setValidationError(null);
    const next = new URLSearchParams(params);
    next.set('plate', result.data);
    setParams(next);
  }

  return { input, setInput, plate, validationError, setValidationError, handleSubmit, clearPlate };
}
