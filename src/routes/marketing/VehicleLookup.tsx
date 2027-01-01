import { LookupHeader } from '@/components/marketing/LookupHeader';
import { usePlateLookup } from '@/hooks/usePlateLookup';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CarFront,
  FileSearch,
  Landmark,
  ShieldCheck,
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
import type { Tone } from '@/constants/statusMaps';
import { queryKeys } from '@/lib/queryKeys';
import { getApiErrorMessage } from '@/lib/utils';
import { getVehicleNumberDetails } from '@/services/vehicleLookup.service';
import type { VehicleNumberDetails } from '@/types/vehicleLookup.types';

const GUIDE_SECTIONS = [
  {
    id: 'rc-fields',
    title: 'What does the RC status tell me?',
    points: [
      'The registration certificate (RC) status shows how the transport office recorded the vehicle at the last update.',
      'Compare the registration number, make and model with the original RC. The owner’s name may be partly hidden for privacy.',
    ],
  },
  {
    id: 'compliance',
    title: 'Where can I find the insurance and PUC dates?',
    points: [
      'Look in the insurance and compliance section of the result to see available expiry dates for insurance and the Pollution Under Control (PUC) certificate.',
      'If a recent renewal is missing, check the latest certificate or receipt.',
    ],
  },
  {
    id: 'evaluation',
    title: 'What does hypothecation mean?',
    points: [
      'A lender is listed against the vehicle. If the seller says the loan has been repaid, ask for the closure letter and compare it with the current RC.',
    ],
  },
  {
    id: 'safety',
    title: 'What should I check in person?',
    points: [
      'Match the engine and chassis numbers on the vehicle to the original RC. Check the service history and have a mechanic inspect the vehicle.',
      'To look for pending fines, select Challans above. Your registration number carries over.',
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

function asYesNo(value: boolean | null): string | null {
  return value === null || value === undefined ? null : value ? 'Yes' : 'No';
}

function withExpiryNote(value: string | null, label: string): string | null {
  const text = asText(value);
  if (!text) return null;
  const expiry = new Date(text);
  if (Number.isNaN(expiry.getTime())) return text;
  const daysLeft = Math.ceil((expiry.getTime() - Date.now()) / 86_400_000);
  if (daysLeft < 0) return `${text} — ${label} expired`;
  if (daysLeft <= 30) return `${text} — ${label} expiring soon`;
  return text;
}

interface DetailRow {
  label: string;
  value: string | null;
  tone?: Tone;
}

function buildResultSections(data: VehicleNumberDetails) {
  const mmv = data.make_model_variant;
  const authority = data.registration_authority;
  const makeModel = [mmv?.make_name, mmv?.model_name, mmv?.variant_name]
    .filter(Boolean)
    .join(' ');

  return [
    {
      title: 'Vehicle & registration',
      icon: CarFront,
      rows: [
        { label: 'Registration number', value: asText(data.plate_number) },
        { label: 'Make, model & variant', value: asText(makeModel || data.certificate_model_name || data.model_summary?.model_name || data.make_summary?.make_name) },
        { label: 'Body style', value: asText(data.model_summary?.body_style) },
        { label: 'Model year', value: asText(data.model_year_summary?.model_year) },
        { label: 'Registration year', value: asText(data.registration_year) },
        { label: 'Manufacture month / year', value: asText(data.manufacture_month_year) },
        { label: 'First registered on', value: asText(data.initial_registration_date) },
        { label: 'Fuel type', value: asText(data.fuel_label || data.fuel_description_raw || mmv?.fuel_name) },
        { label: 'Transmission', value: asText(mmv?.gearbox_name) },
        { label: 'Colour', value: asText(data.exterior_color) },
        { label: 'Seating capacity', value: asText(data.seating_capacity) },
        { label: 'Unladen weight', value: asText(data.unladen_weight) },
        { label: 'Emission norms', value: asText(data.emission_norms_label) },
        { label: 'Vehicle class', value: asText(data.vehicle_class_label || data.certificate_vehicle_class) },
        { label: 'Vehicle segment', value: asText(data.vehicle_segment) },
        { label: 'Commercial vehicle', value: asYesNo(data.is_commercial_vehicle) },
      ] satisfies DetailRow[],
    },
    {
      title: 'RTO & ownership',
      icon: Landmark,
      rows: [
        { label: 'Registered location', value: asText(data.registered_location) },
        { label: 'State', value: asText(authority?.state_label || authority?.state_short_code) },
        { label: 'RTO code', value: asText(authority?.rto_short_code) },
        { label: 'RC status', value: asText(data.certificate_status), tone: /^active$/i.test(data.certificate_status ?? '') ? 'success' : 'warning' },
        { label: 'Registered owner (masked)', value: asText(data.owner_masked_name) },
        { label: 'Owner serial number', value: asText(data.owner_sequence_number) },
      ] satisfies DetailRow[],
    },
    {
      title: 'Loan & hypothecation',
      icon: ShieldCheck,
      rows: [
        {
          label: 'Hypothecated',
          value: asYesNo(data.is_hypothecated),
          tone: data.is_hypothecated ? 'warning' : 'success',
        },
        { label: 'Financier', value: asText(data.financier_name) },
        {
          label: 'RTO NOC issued',
          value: asYesNo(data.is_noc_issued),
          tone: data.is_noc_issued ? 'success' : undefined,
        },
      ] satisfies DetailRow[],
    },
    {
      title: 'Insurance & compliance',
      icon: FileSearch,
      rows: [
        { label: 'Insurer', value: asText(data.insurer_name) },
        { label: 'Insurance valid up to', value: withExpiryNote(data.insurance_expiry_date, 'Insurance') },
        { label: 'PUC valid up to', value: withExpiryNote(data.pollution_certificate_expiry, 'PUC') },
        { label: 'Fitness valid up to', value: withExpiryNote(data.fitness_expiry_date, 'Fitness') },
        { label: 'Road tax valid up to', value: withExpiryNote(data.road_tax_expiry_date, 'Road tax') },
        { label: 'Record last updated', value: asText(data.record_updated_at) },
      ] satisfies DetailRow[],
    },
  ];
}

export default function VehicleLookup() {
  const lookup = usePlateLookup();
  const { plate } = lookup;

  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: queryKeys.vehicleLookup.byNumber(plate ?? ''),
    queryFn: () => getVehicleNumberDetails(plate as string),
    enabled: Boolean(plate),
    retry: false,
  });

  const resultSections = data ? buildResultSections(data) : [];

  return (
    <>
      <SEO
        title="Vehicle registration number lookup"
        description="Check vehicle RC status, RTO, model, insurance, PUC, fitness and hypothecation by registration number. Plus challan and used-car safety checks."
        url={ROUTES.vehicleLookup}
        noindex={Boolean(plate)}
        jsonLd={FAQ_JSON_LD}
      />

      <LookupHeader mode="vehicle" lookup={lookup} loading={isFetching} />
      <div className="mx-auto max-w-6xl px-4 pb-16 [overflow-wrap:anywhere] sm:px-8">

        {isFetching && (
          <div className="mx-auto mt-8 max-w-3xl space-y-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        )}

        {isError && plate && (
          <div
            role="alert"
            className="mt-6 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Could not retrieve details for {plate}</p>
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

        {data && !isFetching && (
          <div aria-live="polite" className="mt-6 space-y-5">
            <div className="flex flex-col gap-4 rounded-2xl border border-blue-100 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Registration details
                </p>
                <h2 className="mt-1 text-xl font-bold">{data.plate_number}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {asText(
                    data.make_model_variant?.make_name ||
                      data.certificate_model_name ||
                      data.registered_location,
                  ) ?? 'Vehicle summary'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {data.certificate_status && (
                  <StatusBadge
                    className="h-auto max-w-full whitespace-normal" label={`RC ${data.certificate_status}`}
                    tone={/^active$/i.test(data.certificate_status) ? 'success' : 'warning'}
                  />
                )}
                {data.model_image_url && (
                  <img
                    src={data.model_image_url}
                    alt={data.make_model_variant?.model_name ?? 'Vehicle model'}
                    loading="lazy"
                    className="h-16 w-24 rounded-md border object-cover"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {resultSections.map((section) => {
                const rows = section.rows.filter((row) => row.value !== null);
                if (rows.length === 0) return null;
                const Icon = section.icon;
                return (
                  <section key={section.title} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-primary" />
                      <h3 className="text-base font-semibold">{section.title}</h3>
                    </div>
                    <dl className="mt-4 divide-y text-sm">
                      {rows.map((row) => (
                        <div
                          key={row.label}
                          className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-3 py-2 first:pt-0 last:pb-0">
                          <dt className="text-muted-foreground">{row.label}</dt>
                          <dd className="text-right font-medium">
                            {row.tone ? (
                              <StatusBadge className="h-auto max-w-full whitespace-normal" label={row.value as string} tone={row.tone} />
                            ) : (
                              row.value
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                );
              })}
            </div>

            <p className="text-xs text-muted-foreground">
              Records are provided by the vehicle data partner and may lag behind the latest RTO
              updates. Always verify original documents before completing a transaction.
            </p>
          </div>
        )}

        <section className="mt-10 grid gap-5 lg:mt-14 lg:grid-cols-[1fr_2fr] lg:gap-12">
          <h2 className="text-2xl font-bold tracking-tight text-[#0a2548] sm:text-3xl">Reading your vehicle record</h2>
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
