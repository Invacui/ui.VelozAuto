import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ChallanCheck from './ChallanCheck';
import { getChallanDetails } from '@/services/challan.service';
import type { ChallanLookupResult } from '@/types/challan.types';

vi.mock('@/services/challan.service', () => ({
  getChallanDetails: vi.fn(),
}));

const mockedGetChallanDetails = vi.mocked(getChallanDetails);

const RESULT: ChallanLookupResult = {
  registration_number: 'DL2CBF6137',
  provider_status: 200,
  summary: {
    registration_number: 'DL2CBF6137',
    vehicle_make: 'KIA',
    vehicle_model: 'SONET',
    vehicle_type: 'LMV',
    pending_count: 1,
    paid_count: 0,
    total_pending_amount: 500,
    total_online_amount: 500,
    total_offline_amount: 0,
    processing_status: 'processed',
    is_processing: false,
    challans: [
      {
        id: 'challan-1',
        challan_number: 'DL2CBF6137_1',
        amount: 500,
        display_amount: '₹1,500',
        offence: 'violation of parking rules',
        date: 'Issued on 17 Dec, 2025',
        location: 'Lajpat Nagar, Delhi',
        status: 'Challan may go to court soon',
        payment_status: null,
        is_payable: true,
        court_name: null,
      },
    ],
    no_data_message: null,
  },
  data: {},
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ChallanCheck />
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>,
  );
}

function submitRegistration(value: string) {
  fireEvent.change(screen.getByLabelText(/registration number/i), {
    target: { value },
  });
  fireEvent.click(screen.getByRole('button', { name: /check challans/i }));
}

beforeEach(() => {
  mockedGetChallanDetails.mockReset();
});

describe('ChallanCheck page states', () => {
  it('shows a validation error without calling the API for an invalid plate', () => {
    renderPage();
    submitRegistration('INVALID');
    expect(screen.getByRole('alert')).toHaveTextContent(/valid registration number/i);
    expect(mockedGetChallanDetails).not.toHaveBeenCalled();
  });

  it('shows loading then the successful challan result', async () => {
    let resolve!: (value: ChallanLookupResult) => void;
    mockedGetChallanDetails.mockReturnValue(new Promise((r) => { resolve = r; }));
    renderPage();
    submitRegistration('DL2CBF6137');

    expect(screen.getByRole('button', { name: /checking/i })).toBeInTheDocument();
    resolve(RESULT);

    await waitFor(() => {
      expect(screen.getByText('violation of parking rules')).toBeInTheDocument();
    });
    expect(screen.getByText('₹1,500')).toBeInTheDocument();
    expect(screen.getByText('Issued on 17 Dec, 2025')).toBeInTheDocument();
    expect(screen.getByText('Lajpat Nagar, Delhi')).toBeInTheDocument();
    expect(screen.getByText('1 pending')).toBeInTheDocument();
  });

  it('shows the no-results state when there are no challans', async () => {
    mockedGetChallanDetails.mockResolvedValue({
      ...RESULT,
      summary: { ...RESULT.summary, pending_count: 0, total_pending_amount: 0, challans: [] },
    });
    renderPage();
    submitRegistration('MH12AB1234');

    await waitFor(() => {
      expect(screen.getByText(/no pending challans found/i)).toBeInTheDocument();
      expect(screen.getByText(/this vehicle has no challan on it/i)).toBeInTheDocument();
    });
  });

  it('shows an error state when the API fails', async () => {
    mockedGetChallanDetails.mockRejectedValue(new Error('Challan service unavailable'));
    renderPage();
    submitRegistration('MH12AB1234');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/could not retrieve challans/i);
    });
    expect(screen.getByText(/challan service unavailable/i)).toBeInTheDocument();
  });
});
