import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import type { ModulePageProps } from './moduleRoutes';
import { App } from '../App';
import { clearInMemorySession } from '../services/authApi';

vi.mock('../features/menu/routes', () => ({
  getPublicMenuSlug: () => undefined,
  menuRoutes: [{
    path: '/modulo-teste', label: 'Módulo de teste', roles: ['OWNER'], ready: true,
    component: ({ online, navigate }: ModulePageProps) => (
      <section>
        <p>Conexão do módulo: {online ? 'online' : 'offline'}</p>
        <button type="button" onClick={() => navigate('/')}>Voltar pelo módulo</button>
      </section>
    ),
  }],
}));
vi.mock('../features/tables/routes', () => ({ tablesRoutes: [] }));

afterEach(() => {
  clearInMemorySession();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

it('navega entre início e módulo, marca a rota ativa e entrega contexto ao componente', async () => {
  window.history.replaceState(null, '', '/');
  let online = true;
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ data: {
    accessToken: crypto.randomUUID(),
    accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
    principal: {
      user: { id: crypto.randomUUID(), name: 'Pessoa', username: 'pessoa', email: 'pessoa@example.invalid' },
      establishment: { id: crypto.randomUUID(), name: 'Loja', slug: 'loja' },
      roles: ['OWNER'], sessionId: crypto.randomUUID(), sessionExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    },
  } }), { status: 200, headers: { 'Content-Type': 'application/json' } })));
  const user = userEvent.setup();
  render(<App />);
  const home = await screen.findByRole('button', { name: 'Início' });
  const module = screen.getByRole('button', { name: 'Módulo de teste' });
  expect(home).toHaveAttribute('aria-current', 'page');
  expect(module).not.toHaveAttribute('aria-current');
  await user.click(module);
  expect(module).toHaveAttribute('aria-current', 'page');
  expect(home).not.toHaveAttribute('aria-current');
  expect(screen.getByText('Conexão do módulo: online')).toBeInTheDocument();
  online = false;
  fireEvent(window, new Event('offline'));
  expect(screen.getByText('Conexão do módulo: offline')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Voltar pelo módulo' }));
  await waitFor(() => expect(window.location.pathname).toBe('/'));
  expect(home).toHaveAttribute('aria-current', 'page');
  await user.click(module);
  await user.click(home);
  await waitFor(() => expect(window.location.pathname).toBe('/'));
  expect(home).toHaveAttribute('aria-current', 'page');
});
