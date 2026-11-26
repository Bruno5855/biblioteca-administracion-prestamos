/**
 * Experto en la Información (GRASP) para Catálogo (Libros) y Ejemplares Físicos.
 */
export const CONDICIONES_EJEMPLAR = [
  'Excelente',
  'Muy bueno',
  'Bueno',
  'Regular',
  'Dañado',
];

export const esCondicionDanada = (condicion) =>
  ['DAÑADO', 'DANADO', 'DAÑADA', 'DANADA'].includes(
    String(condicion ?? '').trim().toUpperCase()
  );

export const CatalogoExpert = {
  validarLibro(datos, librosExistentes, editingId = null) {
    const errores = [];
    if (!datos.isbn?.trim()) errores.push('El ISBN es obligatorio.');
    if (!datos.titulo?.trim()) errores.push('El título es obligatorio.');
    if (!datos.autor?.trim()) errores.push('El autor es obligatorio.');
    if (!datos.editorial?.trim()) errores.push('La editorial es obligatoria.');
    if (!datos.edicion?.trim()) errores.push('La edición es obligatoria.');

    if (datos.isbn?.trim()) {
      const isbnNorm = datos.isbn.trim().toLowerCase();
      const duplicado = librosExistentes.some(
        (l) => l.id !== editingId && l.isbn.trim().toLowerCase() === isbnNorm
      );
      if (duplicado) {
        errores.push(`Ya existe un libro registrado con el ISBN "${datos.isbn.trim()}".`);
      }
    }

    return { valido: errores.length === 0, errores };
  },

  validarEjemplar(datos, ejemplaresExistentes, sedes, editingId = null) {
    const errores = [];
    if (!datos.codigo?.trim()) errores.push('El código de inventario del ejemplar es obligatorio.');
    if (!datos.libro_id) errores.push('Debe asociar el ejemplar a un libro del catálogo.');
    if (!datos.sede_propietaria_id) errores.push('Debe indicar la sede propietaria del ejemplar.');
    if (!datos.condicion?.trim()) errores.push('Debe indicar la condición física del ejemplar.');

    if (datos.codigo?.trim()) {
      const codNorm = datos.codigo.trim().toLowerCase();
      const duplicado = ejemplaresExistentes.some(
        (e) => e.id !== editingId && e.codigo.trim().toLowerCase() === codNorm
      );
      if (duplicado) {
        errores.push(`Ya existe un ejemplar físico con el código "${datos.codigo.trim()}".`);
      }
    }

    const sedeProp = sedes.find((s) => s.id === Number(datos.sede_propietaria_id));
    if (sedeProp && !sedeProp.activa && !editingId) {
      errores.push(
        `No se pueden dar de alta ejemplares nuevos en la sede "${sedeProp.nombre}" porque está dada de baja.`
      );
    }

    return { valido: errores.length === 0, errores };
  },
};
