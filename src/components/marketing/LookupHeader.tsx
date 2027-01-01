import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CarFront, Loader2, ReceiptText, X } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { lookupUrl, parsePlate, type usePlateLookup } from '@/hooks/usePlateLookup';
import { PlatePreview } from './PlatePreview';

type Props = {
  mode: 'vehicle' | 'challan';
  lookup: ReturnType<typeof usePlateLookup>;
  loading: boolean;
};

export function LookupHeader({ mode, lookup, loading }: Props) {
  const { input, setInput, validationError, setValidationError, handleSubmit } = lookup;
  const field = useRef<HTMLInputElement>(null);
  const vehicle = mode === 'vehicle';
  const plate = parsePlate(input).data ?? null;
  const update = (value: string) => {
    setValidationError(null);
    setInput(value.toUpperCase());
  };

  return (
    <section className="relative isolate overflow-hidden border-b border-blue-100 bg-gradient-to-br from-[#f6faff] via-[#eaf4ff] to-[#c6e3ff] text-[#0a2548]">
      <div className="mx-auto grid max-w-6xl items-center gap-3 px-4 py-6 sm:px-8 sm:py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:py-14">
        <div className="min-w-0">
          <nav aria-label="Vehicle checks" className="flex w-fit gap-1 rounded-full bg-[#dce9f8] p-1 text-xs font-semibold sm:text-sm">
            {([
              ['vehicle', 'Vehicle details', ROUTES.vehicleLookup, CarFront],
              ['challan', 'Challans', ROUTES.challanCheck, ReceiptText],
            ] as const).map(([key, label, path, Icon]) => (
              <Link key={key} aria-current={mode === key ? 'page' : undefined}
                to={lookupUrl(path, mode === key ? lookup.plate : plate)}
                className="flex items-center gap-1.5 rounded-full px-3 py-2.5 transition-colors hover:text-blue-700 aria-[current=page]:bg-white aria-[current=page]:text-blue-700 aria-[current=page]:shadow-sm sm:px-5">
                <Icon className="size-4" />{label}
              </Link>
            ))}
          </nav>
          <h1 className="mt-6 text-[clamp(1.8rem,4vw,3.25rem)] font-bold leading-[1.1] tracking-tight">
            {vehicle ? 'Check vehicle details' : 'Check traffic challans'}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
            {vehicle ? 'Look up the registration, insurance, pollution certificate and loan details for an Indian vehicle.' :
              'See pending fines, where each offence happened and how much is due.'}
          </p>
          <form onSubmit={handleSubmit} noValidate className="mt-6">
            <label htmlFor="registration-number" className="text-sm font-semibold">Registration number</label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200">
                <span aria-hidden className="flex h-14 w-10 shrink-0 flex-col items-center justify-center gap-1 bg-blue-700 text-[10px] font-bold tracking-widest text-white">
                  <span className="size-3 rounded-full border-2 border-dotted border-white" />IND
                </span>
                <input id="registration-number" name="registrationNumber" ref={field} value={input}
                  placeholder="MH12AB1234" maxLength={15} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                  onChange={(event) => update(event.target.value)} aria-invalid={!!validationError} aria-describedby="plate-help"
                  className="h-14 w-full min-w-0 bg-transparent px-3 font-mono text-lg font-bold tracking-wider outline-none placeholder:font-normal placeholder:text-slate-400 sm:text-xl" />
                {input && <button type="button" aria-label="Clear registration number" className="p-3 text-slate-500 hover:text-blue-700"
                  onClick={() => { lookup.clearPlate(); field.current?.focus(); }}><X className="size-4" /></button>}
              </div>
              <button disabled={loading} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0563d9] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800 disabled:opacity-70">
                {loading ? <><Loader2 className="size-4 animate-spin" />Checking…</> : <>{vehicle ? 'Check vehicle' : 'Check challans'}<ArrowRight className="size-4" /></>}
              </button>
            </div>
            {validationError ? <p id="plate-help" role="alert" className="mt-3 text-sm text-red-700">{validationError}</p> :
              <p id="plate-help" className="mt-3 text-xs leading-5 text-slate-600">Standard and BH-series plates accepted. Spaces are optional.</p>}
          </form>
        </div>
        <div className={`relative mx-auto w-full max-w-[260px] lg:block lg:max-w-none ${lookup.plate ? 'hidden' : ''}`}>
          <div aria-hidden className="absolute inset-x-0 bottom-[10%] -z-10 mx-auto aspect-square w-[65%] rounded-full bg-gradient-to-b from-white/70 to-transparent" />
          <PlatePreview value={input.replace(/[^A-Z0-9]/g, '')} loading={loading} />
        </div>
      </div>
    </section>
  );
}
