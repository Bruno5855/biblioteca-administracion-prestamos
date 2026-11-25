import React, { useState } from 'react';
import { BookOpen, LoaderCircle } from 'lucide-react';

export function LoginPage({
  onLogin,
  initialError = '',
}) {
  const [nombreUsuario, setNombreUsuario] = useState('encargado_centro');
  const [contraseña, setContraseña] = useState('');
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin({ nombre_usuario: nombreUsuario, contraseña });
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
        <h1>Inicio de sesión</h1>
        <p className="login-description">
          Ingresá con tu cuenta de personal para continuar.
        </p>
        <form className="login-form" onSubmit={submit}>
          <label htmlFor="login-username">Usuario</label>
          <input
            id="login-username"
            autoComplete="username"
            value={nombreUsuario}
            onChange={(event) => setNombreUsuario(event.target.value)}
            required
            maxLength={80}
          />
          <label htmlFor="login-password">Contraseña</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={contraseña}
            onChange={(event) => setContraseña(event.target.value)}
            required
            maxLength={256}
          />
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="btn btn-primary login-submit" disabled={loading}>
            {loading ? <LoaderCircle className="login-spinner" size={17} /> : null}
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </section>
    </main>
  );
}
