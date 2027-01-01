/*
 * From Uiverse.io by ArnavK-09 - https://uiverse.io/ArnavK-09/modern-insect-46
 * MIT License, Copyright (c) ArnavK-09 (Arnav K), ArnavK-09 (Arnav K)
 */
import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { lookupUrl, parsePlate } from '@/hooks/usePlateLookup';

const checkButtonClass =
  'group min-w-0 rounded-2xl bg-gradient-to-br from-yellow-800 via-yellow-600 to-yellow-800 p-1 brightness-150 invert transition ease-in-out hover:rotate-2 hover:scale-105 hover:from-yellow-700 hover:via-yellow-800 hover:to-yellow-600 hover:shadow-lg hover:shadow-yellow-700/60 dark:brightness-100';

function CheckButtonContent({ label }: { label: string }) {
  return (
    <span className="flex h-full w-full items-center justify-center rounded-xl bg-black/80 px-1 py-2 font-semibold backdrop-blur-xl sm:px-6">
      <span className="flex items-center gap-1 whitespace-nowrap text-[clamp(11px,3.4vw,16px)] leading-6 text-yellow-600 group-hover:scale-100 group-hover:text-yellow-500">
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.8"
          className="size-4 shrink-0 stroke-yellow-600 group-hover:stroke-yellow-500 group-hover:stroke-[1.99] min-[360px]:size-5 sm:size-6"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
          />
        </svg>
        {label}
      </span>
    </span>
  );
}

const tools = [
  { to: ROUTES.vehicleLookup, label: 'Check Evaluation' },
  { to: ROUTES.challanCheck, label: 'Check Challan' },
];

export function HeroChecks({ inline = false }: { inline?: boolean }) {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<(typeof tools)[number] | null>(null);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);

  function close() {
    setSelected(null);
    setError('');
    trigger.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const parsed = parsePlate(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      field.current?.focus();
      return;
    }
    navigate(lookupUrl(selected.to, parsed.data));
  }

  return (
    <div role="group" aria-label="Vehicle checks" className="relative z-30 mx-auto w-full max-w-md">
      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        {tools.map((tool) => {
          const content = <CheckButtonContent label={tool.label} />;
          return inline ? (
            <button key={tool.to} type="button" className={checkButtonClass}
              aria-expanded={selected === tool} aria-controls="hero-plate-form"
              onClick={(event) => {
                if (selected === tool) return close();
                trigger.current = event.currentTarget;
                setError('');
                setSelected(tool);
                field.current?.focus();
              }}>
              {content}
            </button>
          ) : (
            <Link key={tool.to} className={checkButtonClass} to={tool.to}>{content}</Link>
          );
        })}
      </div>
      {selected && (
        <form id="hero-plate-form" onSubmit={submit} onKeyDown={(event) => {
          if (event.key === 'Escape') close();
        }} className="mt-3 rounded-2xl border border-blue-100 bg-white p-3 shadow-sm">
          <div className="flex items-center justify-between">
            <label htmlFor="hero-plate" className="text-sm font-semibold text-slate-800">Registration number</label>
            <button type="button" aria-label="Close plate entry" onClick={close} className="p-2 text-slate-500">
              <X className="size-4" />
            </button>
          </div>
          <input id="hero-plate" autoFocus ref={field} value={input} placeholder="e.g. MH12AB1234"
            maxLength={15} autoComplete="off" autoCapitalize="characters" spellCheck={false}
            aria-invalid={!!error} aria-describedby={error ? 'hero-plate-error' : undefined}
            onChange={(event) => { setInput(event.target.value.toUpperCase()); setError(''); }}
            className="h-11 w-full rounded-xl border border-slate-300 px-3 text-base font-semibold tracking-wide text-slate-900 outline-blue-600 placeholder:font-normal" />
          {error && <p id="hero-plate-error" role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
          <button type="submit" className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 text-sm font-semibold text-white">
            {selected.label} <ArrowRight className="size-4" aria-hidden />
          </button>
        </form>
      )}
    </div>
  );
}
