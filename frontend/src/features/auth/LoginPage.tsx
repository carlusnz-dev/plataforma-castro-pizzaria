import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../contexts/useAuth';
import { ApiRequestError } from '../../services/authApi';

interface LoginPageProps {
  online: boolean;
}

export function LoginPage({ online }: LoginPageProps) {
  const { signIn, notice, clearNotice } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [establishmentSlug, setEstablishmentSlug] = useState('');
  const [showEstablishmentField, setShowEstablishmentField] = useState(false);
  const [focusEstablishmentTrigger, setFocusEstablishmentTrigger] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const establishmentInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (showEstablishmentField && focusEstablishmentTrigger > 0) {
      establishmentInputRef.current?.focus();
    }
  }, [showEstablishmentField, focusEstablishmentTrigger]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    const trimmedIdentifier = identifier.trim();
    const trimmedSlug = establishmentSlug.trim();

    if (!trimmedIdentifier) {
      setErrorMessage('Informe seu usuário ou e-mail.');
      return;
    }

    if (!password) {
      setErrorMessage('Informe sua senha.');
      return;
    }

    if (!online) {
      setErrorMessage('Você está offline. Reconecte-se para fazer login.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    clearNotice();

    try {
      await signIn({
        identifier: trimmedIdentifier,
        password,
        ...(trimmedSlug ? { establishmentSlug: trimmedSlug } : {}),
      });
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === 'ESTABLISHMENT_REQUIRED') {
        setShowEstablishmentField(true);
        setFocusEstablishmentTrigger((count) => count + 1);
        setErrorMessage(
          'Sua conta possui acesso a mais de um estabelecimento. Informe o estabelecimento (slug) para continuar.',
        );
      } else if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Não foi possível entrar agora. Verifique sua conexão e tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card auth-card" aria-labelledby="login-title">
      <div className="auth-card-heading">
        <h2 id="login-title">Entrar</h2>
        <p className="auth-subtitle">Acesse a operação da Castro Pizzaria com sua conta.</p>
      </div>

      {notice && (
        <p className="alert-banner alert-notice" role="status">
          {notice}
        </p>
      )}

      {!online && (
        <p className="alert-banner alert-warning" role="status">
          Conexão indisponível. Conecte-se à internet para autenticar sua conta.
        </p>
      )}

      {errorMessage && (
        <p className="alert-banner alert-error" role="alert">
          {errorMessage}
        </p>
      )}

      <form className="auth-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="form-field">
          <label className="form-label" htmlFor="login-identifier">
            Usuário ou e-mail
          </label>
          <input
            id="login-identifier"
            name="identifier"
            type="text"
            className="form-input"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="login-password">
            Senha
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            className="form-input"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
            required
          />
        </div>

        {showEstablishmentField ? (
          <div className="form-field">
            <label className="form-label" htmlFor="login-establishment-slug">
              Estabelecimento (slug)
            </label>
            <input
              ref={establishmentInputRef}
              id="login-establishment-slug"
              name="establishmentSlug"
              type="text"
              className="form-input"
              autoComplete="organization"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="ex.: castro-matriz"
              value={establishmentSlug}
              onChange={(event) => setEstablishmentSlug(event.target.value)}
              disabled={submitting}
            />
          </div>
        ) : (
          <div className="auth-secondary-trigger">
            <button
              type="button"
              className="button-link"
              onClick={() => {
                setShowEstablishmentField(true);
                setFocusEstablishmentTrigger((count) => count + 1);
              }}
              disabled={submitting}
            >
              Informar estabelecimento
            </button>
          </div>
        )}

        <div className="form-actions">
          <button
            type="submit"
            className="button-primary button-full"
            disabled={submitting || !online}
          >
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
        </div>
      </form>
    </section>
  );
}
