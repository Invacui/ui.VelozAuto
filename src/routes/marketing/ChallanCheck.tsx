import { LookupHeader } from '@/components/marketing/LookupHeader';
import { usePlateLookup } from '@/hooks/usePlateLookup';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  IndianRupee,
  MapPin,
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
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/routes';
import { queryKeys } from '@/lib/queryKeys';
import { getApiErrorMessage } from '@/lib/utils';
import { getChallanDetails } from '@/services/challan.service';
import type { ChallanItem, ChallanSummary } from '@/types/challan.types';

const GUIDE_SECTIONS = [
  {
    id: 'what-is-echallan',
    title: 'What does a pending challan show?',
    points: [
      'An e-challan is an electronic traffic ticket. Each available record lists the offence, date, location, fine and payment status.',
    ],
  },
  {
    id: 'how-to-check',
    title: 'Can I use a BH-series number?',
    points: [
      'Yes. Enter the number as it appears on your plate, for example 22BH1234AA. State registrations such as MH12AB1234 work too.',
    ],
  },
  {
    id: 'faqs',
    title: 'Why is a fine I paid still showing?',
    points: [
      'Recent payments can take time to appear here. Compare the challan number with your receipt and check the payment status on the official Parivahan eChallan portal.',
    ],
  },
  {
    id: 'before-buying',
    title: 'What should I ask the seller for?',
    points: [
      'Ask for receipts for any fines that appear here and check again before the transfer. Select Vehicle details above to check the RC and insurance for the same plate.',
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
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {asText(item.challan_number) ? `Challan #${item.challan_number}` : 'Traffic challan'}
          </p>
          <h3 className="mt-1 text-base font-semibold">
            {asText(item.offence) ?? 'Traffic violation'}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-bold">
            {asText(item.display_amount) ?? formatAmount(item.amount) ?? 'Amount not available'}
          </span>
          {asText(item.status) && (
            <StatusBadge className="h-auto max-w-full whitespace-normal" label={item.status as string} tone="warning" />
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
  const lookup = usePlateLookup();
  const { plate } = lookup;

  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: queryKeys.challan.byNumber(plate ?? ''),
    queryFn: () => getChallanDetails(plate as string),
    enabled: Boolean(plate),
    retry: false,
  });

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

      <LookupHeader mode="challan" lookup={lookup} loading={isFetching} />
      <div className="mx-auto max-w-6xl px-4 pb-16 [overflow-wrap:anywhere] sm:px-8">

        {isFetching && (
          <div className="mx-auto mt-8 max-w-3xl space-y-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        )}

        {isError && plate && (
          <div
            role="alert"
            className="mt-6 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Could not retrieve challans for {plate}</p>
              <p className="mt-1">
                {getApiErrorMessage(
                  error,
                  'Check the registration number and try again in a few moments.',
                )}
              </p>
              <button type="button" className="mt-2 font-semibold underline" onClick={() => refetch()}>Try again</button>
            </div>
          </div>
        )}

        {data && !isFetching && summary && (
          <div aria-live="polite" className="mt-6 space-y-5">
            <div className="flex flex-col gap-4 rounded-2xl border border-blue-100 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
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
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-6 text-center text-emerald-950">
                <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                <h3 className="text-lg font-semibold">No pending challans found</h3>
                <p className="max-w-md text-sm text-muted-foreground">
                  This vehicle has no challan on it right now. Verify on the official Parivahan /
                  eChallan portal before completing a transaction.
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

        <section className="mt-10 grid gap-5 lg:mt-14 lg:grid-cols-[1fr_2fr] lg:gap-12">
          <h2 className="text-2xl font-bold tracking-tight text-[#0a2548] sm:text-3xl">Understanding challans</h2>
          <Accordion type="single" collapsible className="divide-y rounded-none border-x-0">
            {GUIDE_SECTIONS.map((section) => (
              <AccordionItem key={section.id} value={section.id}>
                <AccordionTrigger className="items-center px-0 py-5 text-left text-sm font-semibold text-slate-800 hover:text-blue-700 hover:no-underline focus-visible:ring-2 focus-visible:ring-inset sm:text-base">
                  {section.title}
                </AccordionTrigger>
                <AccordionContent className="px-0 text-sm leading-6 text-slate-600">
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

      </div>
    </>
  );
}
