import React, { useState } from 'react';
import { BookOpen, LoaderCircle } from 'lucide-react';

export function LoginPage({
  onLogin,
  onSetup,
  setupRequired = false,
  initialError = '',
}) {
  const [nombreUsuario, setNombreUsuario] = useState('admin_demo');
  const [contraseña, setContraseña] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (setupRequired && contraseña !== confirmacion) {
        throw new Error('Las contraseñas no coinciden.');
      }
      if (setupRequired) {
        await onSetup({ contraseña });
      } else {
        await onLogin({ nombre_usuario: nombreUsuario, contraseña });
      }
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <span className="login-brand-icon"><BookOpen size={24} /></span>
          <span>RedBiblio</span>
        </div>
        <h1>{setupRequired ? 'Configuración inicial' : 'Inicio de sesión'}</h1>
        <p className="login-description">
          {setupRequired
            ? 'Definí la contraseña local para la cuenta admin_demo.'
            : 'Ingresá con tu cuenta de personal para continuar.'}
        </p>
        <form className="login-form" onSubmit={submit}>
          {!setupRequired && (
            <>
              <label htmlFor="login-username">Usuario</label>
              <input
                id="login-username"
                autoComplete="username"
                value={nombreUsuario}
                onChange={(event) => setNombreUsuario(event.target.value)}
                required
                maxLength={80}
              />
            </>
          )}
          <label htmlFor="login-password">
            {setupRequired ? 'Nueva contraseña (mínimo 8 caracteres)' : 'Contraseña'}
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete={setupRequired ? 'new-password' : 'current-password'}
            value={contraseña}
            onChange={(event) => setContraseña(event.target.value)}
            required
            minLength={setupRequired ? 8 : undefined}
            maxLength={256}
          />
          {setupRequired && (
            <>
              <label htmlFor="login-confirm-password">Confirmar contraseña</label>
              <input
                id="login-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmacion}
                onChange={(event) => setConfirmacion(event.target.value)}
                required
                minLength={8}
                maxLength={256}
              />
            </>
          )}
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="btn btn-primary login-submit" disabled={loading}>
            {loading ? <LoaderCircle className="login-spinner" size={17} /> : null}
            {loading
              ? (setupRequired ? 'Configurando...' : 'Ingresando...')
              : (setupRequired ? 'Configurar e ingresar' : 'Ingresar')}
          </button>
        </form>
      </section>
    </main>
  );
}
