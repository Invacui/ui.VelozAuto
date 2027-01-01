import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { login } from '@/services/auth.service';
import Login from './Login';

vi.mock('@/services/auth.service', () => ({ login: vi.fn(), googleLogin: vi.fn() }));
vi.mock('@/components/auth/GoogleSignInButton', () => ({ GoogleSignInButton: () => null }));
vi.mock('@/store/hooks', () => ({ useAppDispatch: () => vi.fn() }));

it.each(['ADMIN', 'EMPLOYEE', 'USER'] as const)('sends %s directly to the correct dashboard', async role => {
  vi.mocked(login).mockResolvedValueOnce({
    user: { role }, accessToken: 'test', refreshToken: 'test',
  } as Awaited<ReturnType<typeof login>>);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/account" element={<div>Account home</div>} />
          <Route path="/admin" element={<div>Staff home</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Email' }));
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'test@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText(role === 'USER' ? 'Account home' : 'Staff home')).toBeInTheDocument();
});
