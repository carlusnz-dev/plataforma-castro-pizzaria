import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../../App';

vi.mock('./PublicMenuPage', () => ({ PublicMenuPage: ({ slug }: { slug: string }) => <p>Slug recebido: {slug}</p> }));
afterEach(() => { vi.unstubAllGlobals(); window.history.replaceState(null, '', '/'); });
it('entrega o slug decodificado ao módulo sem consultar a sessão', () => {
  window.history.replaceState(null, '', '/c/loja%2Dcentro');
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  render(<App />);
  expect(screen.getByText('Slug recebido: loja-centro')).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});
it('mantém segmento com codificação inválida público e indisponível', () => {
  window.history.replaceState(null, '', '/c/%E0%A4%A');
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  render(<App />);
  expect(screen.getByText('Cardápio indisponível.')).toBeInTheDocument();
  expect(window.location.pathname).toBe('/c/%E0%A4%A');
  expect(fetchMock).not.toHaveBeenCalled();
});
it('aceita barra final no endereço público sem consultar sessão', () => {
  window.history.replaceState(null, '', '/c/loja/');
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  render(<App />);
  expect(screen.getByText('Slug recebido: loja')).toBeInTheDocument();
  expect(window.location.pathname).toBe('/c/loja/');
  expect(fetchMock).not.toHaveBeenCalled();
});
