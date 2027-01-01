import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  FileSearch,
  IndianRupee,
  Loader2,
  MapPin,
  ReceiptText,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { SEO } from '@/components/common/SEO';
import { StatusBadge } from '@/components/common/StatusBadge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/routes';
import { queryKeys } from '@/lib/queryKeys';
import { getApiErrorMessage } from '@/lib/utils';
import { registrationNumberSchema } from '@/lib/validations';
import { getChallanDetails } from '@/services/challan.service';
import type { ChallanItem, ChallanSummary } from '@/types/challan.types';

const GUIDE_SECTIONS = [
  {
    id: 'what-is-echallan',
    title: 'What is an e-challan and why should you check it?',
    points: [
      'An e-challan is a traffic penalty issued electronically for violations such as overspeeding, parking in a no-parking zone, not wearing a helmet or seatbelt, or jumping a red light.',
      'Pending challans stay linked to the registration number, so checking them before buying a used vehicle protects you from inheriting another owner\'s fines.',
      'Unpaid challans can appear as pending in the Parivahan / state transport portal and may cause friction during RC transfer or insurance claims.',
    ],
  },
  {
    id: 'how-to-check',
    title: 'How to check challan status by vehicle number',
    points: [
      'Enter your Indian registration number above (for example MH12AB1234 or 22BH1234AA) and select Check challans.',
      'The tool fetches the latest available pending challan summary, including amount, offence, issue date, location and status where provided.',
      'For authoritative payment and receipt history, always confirm on the official Parivahan eChallan portal or your state transport department website.',
    ],
  },
  {
    id: 'before-buying',
    title: 'Challan clearance checklist before buying a used vehicle',
    points: [
      'Ask the seller to clear all pending online and virtual-court challans and share payment receipts before you hand over the balance.',
      'Re-check the registration number on the day of RC transfer, because recently issued challans may not appear in older records.',
      'Combine this check with our Vehicle Evaluation (RC, insurance, PUC, fitness and hypothecation) for a complete pre-purchase picture.',
      'Record a "no pending traffic penalties" undertaking in the sale agreement to protect yourself against later disputes.',
    ],
  },
  {
    id: 'faqs',
    title: 'Frequently asked questions about challan checks',
    points: [
      'Can I check challans for a BH-series vehicle? Yes, standard state-series and BH-series registration formats are supported.',
      'Why does a challan show a legal fee or court status? Some offences are escalated to a virtual court, which adds a legal fee and a separate court status.',
      'How fresh is the data? Records come from the vehicle data partner and can lag behind recent RTO or portal updates; treat results as indicative.',
    ],
  },
];

const FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: GUIDE_SECTIONS.map((section) => ({
    '@type': 'Question',
    name: section.title,
    acceptedAnswer: { '@type': 'Answer', text: section.points.join(' ') },
  })),
};

function asText(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function formatAmount(value: number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

function summaryTone(summary: ChallanSummary): 'success' | 'warning' {
  return summary.pending_count > 0 || summary.challans.length > 0 ? 'warning' : 'success';
}

function ChallanCard({ item }: { item: ChallanItem }) {
  return (
    <article className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {asText(item.challan_number) ? `Challan #${item.challan_number}` : 'Traffic challan'}
          </p>
          <h3 className="mt-1 text-base font-semibold">
            {asText(item.offence) ?? 'Traffic violation'}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold">
            {asText(item.display_amount) ?? formatAmount(item.amount) ?? 'Amount not available'}
          </span>
          {asText(item.status) && (
            <StatusBadge label={item.status as string} tone="warning" />
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        <div className="flex items-start gap-2">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <dt className="text-xs text-muted-foreground">Issued on</dt>
            <dd className="font-medium">{asText(item.date) ?? 'Not available'}</dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <dt className="text-xs text-muted-foreground">Location</dt>
            <dd className="font-medium">{asText(item.location) ?? 'Not available'}</dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <dt className="text-xs text-muted-foreground">Status / court</dt>
            <dd className="font-medium">
              {asText(item.payment_status) ?? asText(item.court_name) ?? asText(item.status) ?? 'Pending'}
            </dd>
          </div>
        </div>
      </dl>
    </article>
  );
}

export default function ChallanCheck() {
  const [input, setInput] = useState('');
  const [plate, setPlate] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { data, isFetching, isError, error } = useQuery({
    queryKey: queryKeys.challan.byNumber(plate ?? ''),
    queryFn: () => getChallanDetails(plate as string),
    enabled: Boolean(plate),
    retry: false,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = input.trim().toUpperCase().replace(/[\s-]+/g, '');
    const parsed = registrationNumberSchema.safeParse(normalized);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Enter a valid registration number');
      setPlate(null);
      return;
    }
    setValidationError(null);
    setPlate(parsed.data);
  };

  const summary = data?.summary;
  const hasResults = Boolean(summary && summary.challans.length > 0);

  return (
    <>
      <SEO
        title="Check pending e-challans by vehicle number"
        description="Check pending traffic challans, fine amount, offence, date, location and status by Indian vehicle registration number before buying or selling a used vehicle."
        url={ROUTES.challanCheck}
        noindex={Boolean(plate)}
        jsonLd={FAQ_JSON_LD}
      />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ReceiptText className="h-5 w-5" />
          </span>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
            Vehicle challan check
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">
            Enter an Indian registration number to check pending e-challans, fine amounts,
            offences and payment status before you buy or sell a vehicle.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mx-auto mt-8 max-w-xl rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="challan-registration-number">Registration number</Label>
              <Input
                id="challan-registration-number"
                name="registrationNumber"
                placeholder="e.g. MH12AB1234"
                autoComplete="off"
                maxLength={15}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value.toUpperCase());
                  if (validationError) setValidationError(null);
                }}
                aria-invalid={Boolean(validationError)}
                className={validationError ? 'border-red-500' : undefined}
              />
            </div>
            <Button type="submit" disabled={isFetching} className="sm:w-auto">
              {isFetching ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              {isFetching ? 'Checking…' : 'Check challans'}
            </Button>
          </div>
          {validationError ? (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {validationError}
            </p>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">
              Try a standard plate like MH12AB1234 or a BH-series plate like 22BH1234AA.
            </p>
          )}
        </form>

        {isFetching && (
          <div className="mx-auto mt-8 max-w-3xl space-y-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        )}

        {isError && plate && (
          <div
            role="alert"
            className="mx-auto mt-6 flex max-w-xl gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Could not retrieve challans for {plate}</p>
              <p className="mt-1">
                {getApiErrorMessage(
                  error,
                  'Check the registration number and try again in a few moments.',
                )}
              </p>
            </div>
          </div>
        )}

        {data && !isFetching && summary && (
          <div className="mt-8 space-y-5">
            <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Challan summary
                </p>
                <h2 className="mt-1 text-xl font-bold">{summary.registration_number}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[summary.vehicle_make, summary.vehicle_model]
                    .filter(Boolean)
                    .join(' ') || 'Vehicle challan details'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-lg font-bold">
                  <IndianRupee className="h-4 w-4 text-primary" />
                  {(summary.total_pending_amount || 0).toLocaleString('en-IN')}
                </span>
                <StatusBadge
                  label={`${summary.pending_count} pending`}
                  tone={summaryTone(summary)}
                />
              </div>
            </div>

            {hasResults ? (
              <div className="space-y-4">
                {summary.challans.map((item, index) => (
                  <ChallanCard key={item.id ?? `${item.date}-${index}`} item={item} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-8 text-center shadow-sm">
                <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                <h3 className="text-lg font-semibold">No pending challans found</h3>
                <p className="max-w-md text-sm text-muted-foreground">
                  {asText(summary.no_data_message) ??
                    'We could not find any pending challans for this registration number. Verify on the official Parivahan portal before completing a transaction.'}
                </p>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Challan records are provided by the vehicle data partner and may lag behind official
              RTO or eChallan portal updates. Always verify and settle dues on the official portal
              before completing a transaction.
            </p>
          </div>
        )}

        <section className="mx-auto mt-14 max-w-3xl">
          <h2 className="text-xl font-bold">Challan check & used-car purchase guide</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Understand traffic penalties and what else to verify using a registration number.
          </p>
          <Accordion type="single" collapsible className="mt-5">
            {GUIDE_SECTIONS.map((section) => (
              <AccordionItem key={section.id} value={section.id}>
                <AccordionTrigger className="text-left text-sm font-semibold">
                  {section.title}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  <ul className="list-disc space-y-2 pl-5">
                    {section.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <section className="mx-auto mt-10 max-w-3xl rounded-xl border bg-muted/40 p-6 text-sm">
          <div className="flex items-center gap-2">
            <FileSearch className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Check the complete vehicle record too</h2>
          </div>
          <p className="mt-1 text-muted-foreground">
            Run a Vehicle Evaluation to verify RC status, RTO, insurance, PUC, fitness and loan
            hypothecation alongside your challan check.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild size="sm" variant="default">
              <Link to={ROUTES.vehicleLookup}>Vehicle evaluation</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={ROUTES.vehicles}>Browse vehicles</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={ROUTES.sell}>Sell your vehicle</Link>
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
