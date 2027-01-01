import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { getChallanDetails } from '@/services/challan.service';
import { getVehicleNumberDetails } from '@/services/vehicleLookup.service';
import ChallanCheck from '@/routes/marketing/ChallanCheck';
import VehicleLookup from '@/routes/marketing/VehicleLookup';
import { HeroChecks } from './HeroChecks';

vi.mock('@/services/challan.service', () => ({ getChallanDetails: vi.fn() }));
vi.mock('@/services/vehicleLookup.service', () => ({ getVehicleNumberDetails: vi.fn() }));

function Location() {
  const { pathname, search } = useLocation();
  return <output>{pathname + search}</output>;
}

function setup(path = '/', inline = true) {
  render(
    <HelmetProvider>
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[path]}>
          <Location />
          <Routes>
            <Route path="/" element={<HeroChecks inline={inline} />} />
            <Route path="/challan-check" element={<ChallanCheck />} />
            <Route path="/vehicle-lookup" element={<VehicleLookup />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getChallanDetails).mockReturnValue(new Promise(() => {}));
  vi.mocked(getVehicleNumberDetails).mockReturnValue(new Promise(() => {}));
});

it('links from the desktop hero to both check pages', () => {
  setup('/', false);
  expect(screen.getByRole('link', { name: 'Check Evaluation' })).toHaveAttribute('href', '/vehicle-lookup');
  expect(screen.getByRole('link', { name: 'Check Challan' })).toHaveAttribute('href', '/challan-check');
});

it.each([
  ['Check Evaluation', '/vehicle-lookup', getVehicleNumberDetails],
  ['Check Challan', '/challan-check', getChallanDetails],
] as const)('validates mobile entry and starts %s from the URL', async (label, path, api) => {
  setup();
  fireEvent.click(screen.getByRole('button', { name: label }));
  const input = screen.getByLabelText('Registration number');
  expect(input).toHaveFocus();
  fireEvent.change(input, { target: { value: 'wrong' } });
  fireEvent.submit(input.closest('form')!);
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(api).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: 'mh 12-ab 1234' } });
  fireEvent.submit(input.closest('form')!);
  expect(screen.getByText(path + '?plate=MH12AB1234')).toBeInTheDocument();
  expect(screen.getByLabelText('Registration number')).toHaveValue('MH12AB1234');
  await waitFor(() => expect(api).toHaveBeenCalledWith('MH12AB1234'));
  expect(api).toHaveBeenCalledTimes(1);
});

it('rejects an invalid plate in a direct link before calling the API', () => {
  setup('/challan-check?plate=INVALID');
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(getChallanDetails).not.toHaveBeenCalled();
});

it('previews the plate, carries it to challans and clears the URL on reset', async () => {
  setup('/vehicle-lookup');
  fireEvent.change(screen.getByLabelText('Registration number'), { target: { value: 'dl 2c-bf 6137' } });
  expect(screen.getByText('DL2CBF6137')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Challans' }));
  expect(screen.getByText('/challan-check?plate=DL2CBF6137')).toBeInTheDocument();
  await waitFor(() => expect(getChallanDetails).toHaveBeenCalledWith('DL2CBF6137'));
  fireEvent.click(screen.getByRole('button', { name: 'Clear registration number' }));
  expect(screen.getByText('/challan-check')).toBeInTheDocument();
  expect(screen.getByLabelText('Registration number')).toHaveValue('');
  expect(screen.getByLabelText('Registration number')).toHaveFocus();
});
