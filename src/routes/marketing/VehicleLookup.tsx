import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CarFront,
  FileSearch,
  Landmark,
  Loader2,
  Search,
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/routes';
import type { Tone } from '@/constants/statusMaps';
import { queryKeys } from '@/lib/queryKeys';
import { getApiErrorMessage } from '@/lib/utils';
import { registrationNumberSchema } from '@/lib/validations';
import { getVehicleNumberDetails } from '@/services/vehicleLookup.service';
import type { VehicleNumberDetails } from '@/types/vehicleLookup.types';

const GUIDE_SECTIONS = [
  {
    id: 'challan',
    title: 'How to check pending e-challans by vehicle number',
    points: [
      'Search your registration number on the Parivahan eChallan portal or your state transport department website to see pending traffic fines.',
      'Keep the last digits of the chassis and engine number handy — many state portals ask for them along with the RC number.',
      'Ask the seller for a challan clearance receipt or a written declaration that no traffic penalties are outstanding on the vehicle.',
      'Unpaid challans can block RC transfer at the RTO and, in several states, follow the vehicle to the new owner.',
      'Add a "no pending challans" clause in the sale agreement and re-check the portal on the day of transfer.',
    ],
  },
  {
    id: 'safety',
    title: 'Safety guidelines before purchasing a used vehicle',
    points: [
      'Verify that the RC status is ACTIVE and the registered owner name matches the seller’s government ID and sale letter.',
      'Physically match the chassis and engine number stamped on the vehicle with the numbers printed on the RC.',
      'Never pay token money or transfer funds before inspecting the original RC, insurance policy and RTO records.',
      'Take an independent mechanic along for a pre-purchase inspection and a road test to check engine, brakes, suspension and electronics.',
      'For an inter-state purchase, obtain an RTO NOC from the registering state before applying for re-registration.',
      'Beware of cars with repeatedly changed owners, altered chassis plates, rebuilt salvage titles or missing service history.',
    ],
  },
  {
    id: 'evaluation',
    title: 'Vehicle evaluation checklist: RC, loan and hypothecation',
    points: [
      'Check whether the vehicle is hypothecated (under loan). A financed vehicle cannot be transferred without lender NOC and Form 35.',
      'Confirm NOC issuance status with the financier directly and collect the original loan closure letter before paying the balance.',
      'Review manufacture month/year, registration year, fuel type, emission norms (such as BS VI), seating capacity and vehicle class.',
      'Compare the odometer reading with service records, insurance claims and PUC history to spot possible tampering.',
      'Verify that the seller has the original RC, insurance copy, PUC certificate, road tax receipt and a signed Form 29/30 for transfer.',
    ],
  },
  {
    id: 'compliance',
    title: 'Insurance, PUC, fitness and road tax validity checks',
    points: [
      'Ensure motor insurance is active; a lapsed policy means you cannot legally drive the vehicle home after purchase.',
      'Get the insurance policy transferred to your name immediately after RC transfer to avoid claim rejection.',
      'Check the Pollution Under Control (PUC) expiry date and renew it before taking delivery if it has expired.',
      'Commercial vehicles must carry a valid fitness certificate; verify its expiry along with road tax payment status.',
      'Renew or transfer the FASTag and check for any pending parking or toll dues linked to the registration number.',
    ],
  },
  {
    id: 'rc-fields',
    title: 'How to read the registration details shown above',
    points: [
      'Registered location and RTO code tell you where the vehicle was first registered and which regional transport office manages it.',
      'Certificate status indicates whether the RC is ACTIVE, SUSPENDED, CANCELLED or EXPIRED at the time of the last record update.',
      'Owner details are masked for privacy; the full name should only be verified offline against the original RC and seller ID.',
      'Expiry dates for insurance, PUC, fitness and road tax are informational and may lag behind recent renewals at the RTO.',
      'This lookup shows registration and compliance summary data — it does not display challan or challan-payment history.',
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
        { label: 'RC status', value: asText(data.certificate_status), tone: 'success' },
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
  const [input, setInput] = useState('');
  const [plate, setPlate] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { data, isFetching, isError, error } = useQuery({
    queryKey: queryKeys.vehicleLookup.byNumber(plate ?? ''),
    queryFn: () => getVehicleNumberDetails(plate as string),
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

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <FileSearch className="h-5 w-5" />
          </span>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
            Vehicle registration number lookup
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">
            Enter an Indian registration number to view a summary of the vehicle’s RC, RTO,
            insurance and compliance record before you buy or sell.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mx-auto mt-8 max-w-xl rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="registration-number">Registration number</Label>
              <Input
                id="registration-number"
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
              {isFetching ? 'Checking…' : 'Check vehicle'}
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
            <Skeleton className="h-48 w-full" />
          </div>
        )}

        {isError && plate && (
          <div
            role="alert"
            className="mx-auto mt-6 flex max-w-xl gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Could not retrieve details for {plate}</p>
              <p className="mt-1">
                {getApiErrorMessage(
                  error,
                  'Check the registration number and try again in a few moments.',
                )}
              </p>
            </div>
          </div>
        )}

        {data && !isFetching && (
          <div className="mt-8 space-y-5">
            <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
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
              <div className="flex items-center gap-3">
                {data.certificate_status && (
                  <StatusBadge
                    label={`RC ${data.certificate_status}`}
                    tone={/active/i.test(data.certificate_status) ? 'success' : 'warning'}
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
                  <section key={section.title} className="rounded-xl border bg-card p-5 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-primary" />
                      <h3 className="text-base font-semibold">{section.title}</h3>
                    </div>
                    <dl className="mt-4 divide-y text-sm">
                      {rows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-start justify-between gap-4 py-2 first:pt-0 last:pb-0">
                          <dt className="text-muted-foreground">{row.label}</dt>
                          <dd className="text-right font-medium">
                            {row.tone ? (
                              <StatusBadge label={row.value as string} tone={row.tone} />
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

        <section className="mx-auto mt-14 max-w-3xl">
          <h2 className="text-xl font-bold">Challan, evaluation & purchase safety guide</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Everything you should verify using a registration number before buying a used vehicle.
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
          <h2 className="font-semibold">Ready to take the next step?</h2>
          <p className="mt-1 text-muted-foreground">
            Browse inspected vehicles, compare variants or estimate your loan instalment.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild size="sm" variant="default">
              <Link to={ROUTES.challanCheck}>Check pending challans</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={ROUTES.vehicles}>Browse vehicles</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={ROUTES.sell}>Sell your vehicle</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={ROUTES.emiCalculator}>EMI calculator</Link>
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}
