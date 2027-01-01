import { Link } from 'react-router-dom';
import { ArrowRight, FileSearch, ReceiptText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

const TOOLS = [
  {
    to: ROUTES.vehicleLookup,
    icon: FileSearch,
    eyebrow: 'Vehicle evaluation',
    title: 'Verify any registration number',
    description:
      'Check RC status, RTO, model, insurance, PUC, fitness and loan details in one place before you buy.',
    cta: 'Check vehicle',
  },
  {
    to: ROUTES.challanCheck,
    icon: ReceiptText,
    eyebrow: 'Challan check',
    title: 'Check pending e-challans',
    description:
      'See pending traffic fines, offence, amount, date, location and status by vehicle number in seconds.',
    cta: 'Check challans',
  },
];

/** Quick-access cards placed directly below the hero for the two lookup tools. */
export function ToolCards() {
  return (
    <section aria-label="Vehicle check tools" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {TOOLS.map(({ to, icon: Icon, eyebrow, title, description, cta }) => (
          <div
            key={to}
            className="group rounded-2xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
            <div className="flex items-start gap-4">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  {eyebrow}
                </p>
                <h2 className="mt-1 text-lg font-bold sm:text-xl">{title}</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
                <Button asChild size="sm" className="mt-4">
                  <Link to={to}>
                    {cta} <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default ToolCards;
