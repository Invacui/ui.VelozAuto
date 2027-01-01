import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { store } from '@/store';
import { clearAuth, setAuth } from '@/store/auth.slice';
import { setSellerMode } from '@/services/auth.service';
import { StaffGuard } from '@/guards/AuthGuard';
import { DashboardTopbar } from './DashboardTopbar';

vi.mock('@/services/auth.service', () => ({ setSellerMode: vi.fn(), logout: vi.fn() }));
afterEach(() => {
  cleanup();
  store.dispatch(clearAuth());
  vi.restoreAllMocks();
});

it('allows cancellation, then opens the listing dashboard and locks the switch on', async () => {
  const user = {
    id: 'seller', name: 'Seller', role: 'USER' as const, email: 'seller@example.com',
    emailVerified: true, phoneVerified: true, sellerMode: false,
  };
  store.dispatch(setAuth({ user, accessToken: 'test' }));
  vi.mocked(setSellerMode).mockResolvedValue({ ...user, sellerMode: true });
  vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  render(
    <Provider store={store}>
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/account']}>
          <Routes>
            <Route path="/account" element={<DashboardTopbar showStaffLinks />} />
            <Route path="/admin" element={<StaffGuard><Link to="/account">Back to account</Link></StaffGuard>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
  const toggle = screen.getByRole('switch', { name: 'Seller mode' });
  fireEvent.click(toggle);
  expect(setSellerMode).not.toHaveBeenCalled();
  fireEvent.click(toggle);
  fireEvent.click(await screen.findByText('Back to account'));
  expect(screen.getByRole('switch')).toBeChecked();
  expect(screen.getByRole('switch')).toBeDisabled();
  expect(screen.getByRole('link', { name: 'Vehicles' })).toHaveAttribute('href', '/admin/vehicles');
});
