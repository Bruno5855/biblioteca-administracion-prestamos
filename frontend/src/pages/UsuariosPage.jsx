import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { FormErrors } from '../components/Common/FormErrors';
import { bibliotecaService } from '../services/bibliotecaService';

const EMPTY_FORM = {
  nombre_usuario: '',
  contraseña: '',
  confirmar_contraseña: '',
};

function obtenerErrores(error) {
  const detalle = error instanceof Error ? error.message : null;
  if (Array.isArray(detalle)) {
    return detalle.map((item) =>
      typeof item?.msg === 'string' ? item.msg : 'Los datos no son válidos.'
    );
  }
  return [
    typeof detalle === 'string' && detalle
      ? detalle
      : 'No se pudo crear el usuario.',
  ];
}

export function UsuariosPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errores, setErrores] = useState([]);
  const [mensajeExito, setMensajeExito] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrores([]);
    setMensajeExito('');

    if (form.contraseña !== form.confirmar_contraseña) {
      setErrores(['Las contraseñas no coinciden.']);
      return;
    }

    try {
      const usuario = await bibliotecaService.createUsuario({
        nombre_usuario: form.nombre_usuario.trim(),
        contraseña: form.contraseña,
      });
      setMensajeExito(`El usuario "${usuario.nombre_usuario}" fue creado.`);
      setForm(EMPTY_FORM);
    } catch (error) {
      setErrores(obtenerErrores(error));
    }
  };

  return (
    <div className="user-create-page">
      <section className="card user-create-card">
        <div className="card-header user-create-header">
          <span className="user-create-icon" aria-hidden="true">
            <UserPlus size={20} />
          </span>
          <h2 className="card-title">
            Crear usuario del sistema
          </h2>
          <p className="card-subtitle">
            Crea una cuenta para que otro operador pueda iniciar sesión.
            La contraseña se almacenará protegida.
          </p>
        </div>

        <form className="form-stack user-create-form" onSubmit={handleSubmit}>
          <FormErrors errores={errores} />
          {mensajeExito && (
            <div className="alert-box info" role="status">
              {mensajeExito}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="usuario-nombre">Nombre de usuario *</label>
            <input
              id="usuario-nombre"
              type="text"
              autoComplete="username"
              minLength={1}
              maxLength={80}
              required
              value={form.nombre_usuario}
              onChange={(event) =>
                setForm({ ...form, nombre_usuario: event.target.value })
              }
            />
          </div>

          <div className="form-grid user-password-grid">
            <div className="form-field">
              <label htmlFor="usuario-contrasena">Contraseña *</label>
              <input
                id="usuario-contrasena"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={256}
                required
                value={form.contraseña}
                onChange={(event) =>
                  setForm({ ...form, contraseña: event.target.value })
                }
              />
              <span className="muted">Entre 8 y 256 caracteres.</span>
            </div>

            <div className="form-field">
              <label htmlFor="usuario-confirmar-contrasena">
                Confirmar contraseña *
              </label>
              <input
                id="usuario-confirmar-contrasena"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={256}
                required
                value={form.confirmar_contraseña}
                onChange={(event) =>
                  setForm({
                    ...form,
                    confirmar_contraseña: event.target.value,
                  })
                }
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary user-create-submit">
            Crear usuario
          </button>
        </form>
      </section>
    </div>
  );
}
