import { useState, type FormEvent } from 'react';
import { useAuth } from '../../contexts/useAuth';
import { ApiRequestError } from '../../services/authApi';

interface ChangePasswordPageProps {
  online: boolean;
  onBack: () => void;
}

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 128;

export function ChangePasswordPage({ online, onBack }: ChangePasswordPageProps) {
  const { updatePassword } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (!currentPassword) {
      setErrorMessage('Informe sua senha atual.');
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(`A nova senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }

    if (newPassword.length > MAX_PASSWORD_LENGTH) {
      setErrorMessage(`A nova senha deve ter no máximo ${MAX_PASSWORD_LENGTH} caracteres.`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('A confirmação da nova senha não coincide.');
      return;
    }

    if (!online) {
      setErrorMessage('Você está offline. Reconecte-se para alterar sua senha.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      await updatePassword({
        currentPassword,
        newPassword,
      });
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Não foi possível alterar a senha agora. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card auth-card" aria-labelledby="change-password-title">
      <div className="auth-card-heading">
        <h2 id="change-password-title">Alterar senha</h2>
        <p className="auth-subtitle">
          Use pelo menos 12 caracteres. Ao confirmar, todas as sessões ativas serão encerradas.
        </p>
      </div>

      {!online && (
        <p className="alert-banner alert-warning" role="status">
          Conexão indisponível. Conecte-se à internet para alterar sua senha.
        </p>
      )}

      {errorMessage && (
        <p className="alert-banner alert-error" role="alert">
          {errorMessage}
        </p>
      )}

      <form className="auth-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="form-field">
          <label className="form-label" htmlFor="current-password">
            Senha atual
          </label>
          <input
            id="current-password"
            name="currentPassword"
            type="password"
            className="form-input"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="new-password">
            Nova senha
          </label>
          <input
            id="new-password"
            name="newPassword"
            type="password"
            className="form-input"
            autoComplete="new-password"
            aria-describedby="new-password-hint"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            disabled={submitting}
            minLength={MIN_PASSWORD_LENGTH}
            required
          />
          <p id="new-password-hint" className="form-hint">
            Mínimo de {MIN_PASSWORD_LENGTH} caracteres.
          </p>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="confirm-new-password">
            Confirmar nova senha
          </label>
          <input
            id="confirm-new-password"
            name="confirmPassword"
            type="password"
            className="form-input"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-actions form-actions-row">
          <button
            type="submit"
            className="button-primary"
            disabled={submitting || !online}
          >
            {submitting ? 'Alterando...' : 'Alterar senha'}
          </button>
          <button
            type="button"
            className="button-secondary"
            onClick={onBack}
            disabled={submitting}
          >
            Voltar
          </button>
        </div>
      </form>
    </section>
  );
}
