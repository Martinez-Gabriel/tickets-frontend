# Entradas - Ballet (Vite + React)

Landing page delicada en tonos pastel para reservar entradas de una gala de danza.

## Características

- Carrusel responsive con auto-slide.
- Formulario "Reserva de Entradas":
  - Datos de quien reserva: nombre, apellido y mail.
  - Entradas vinculadas dinámicas: pares de nombre y apellido, con botón para agregar y "X" para eliminar.
  - Dropdown con alumnos del instituto.
  - Botón Reservar con validaciones mínimas.
- UI elegante con fuentes Poppins y Dancing Script.

## Requisitos

- Node.js 18+

## Cómo ejecutar

```bash
npm install
npm run dev
```

Abrí el link que te muestre (por defecto http://localhost:5173).

## Build de producción (opcional)

```bash
npm run build
npm run preview
```

## Personalización

- Reemplazá las imágenes en `public/images/`.
- Editá la lista en `src/data/students.js`.
- Ajustá colores en `src/styles.css`.
