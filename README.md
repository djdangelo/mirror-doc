# mirror-doc

Convierte Markdown (`.md`) a **Word (`.docx`)** y **PDF** directamente en el navegador, manteniendo la estructura y el aspecto del original. Sin servidor: tus archivos no salen de tu equipo.

> **Estado:** en construcción.

## Funcionalidades

- Carga de archivos `.md` o pegado/edición de texto, con vista previa.
- Exportación a `.docx` y `.pdf` con texto seleccionable (sin capturas de pantalla).
- Soporte de Markdown con GFM: encabezados, negrita, cursiva, tachado, código en línea y en bloque, enlaces, imágenes, listas ordenadas, viñetas y casillas, citas, tablas con alineación, notas al pie, líneas horizontales y front-matter.
- Elección de tamaño de página (A4, Carta, Oficio) y de fuente; las fuentes se incrustan para que el documento se vea igual en cualquier equipo.
- Imágenes desde URLs `data:`, archivos cargados junto al `.md` o URLs remotas.
- Panel de advertencias de fidelidad: si algo no se puede reproducir igual (una imagen inaccesible, una tabla muy ancha, HTML crudo), se avisa en lugar de perderse en silencio.
- Interfaz en español e inglés.

## Stack

TypeScript (sin framework) · Vite · Tailwind CSS v4 · remark · docx · jsPDF · Vitest · ESLint · Prettier

## Requisitos

- Node.js (LTS)
- npm

## Uso local

```bash
npm install
npm run dev
```

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Sirve el build localmente |
| `npm run typecheck` | Verificación de tipos |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm run test` | Tests con Vitest |

## Despliegue

Cada push a `main` ejecuta el workflow `.github/workflows/deploy.yml`: verifica tipos, lint y tests, construye y publica en GitHub Pages. En el repositorio, **Settings → Pages → Source** debe estar en **GitHub Actions**.

## Arquitectura

```
src/
  domain/          modelo intermedio del documento, contratos y advertencias de fidelidad
  application/     casos de uso
  infrastructure/  parser de Markdown, exportadores DOCX/PDF, imágenes, fuentes, descarga
  shared/theme/    tokens visuales compartidos por exportadores y vista previa
  presentation/    interfaz e i18n
  main.ts          raíz de composición
```

El Markdown se parsea a un modelo intermedio propio; cada exportador trabaja sobre ese modelo y sobre los mismos tokens de tema, de modo que DOCX, PDF y vista previa son coherentes entre sí.

## Contribuir

- Estándar de código y reglas de arquitectura: [`CLAUDE.md`](CLAUDE.md).
- Commits: [Conventional Commits](https://www.conventionalcommits.org/) + [gitmoji](https://gitmoji.dev/), con los scopes definidos en `.vscode/settings.json`. Formato: `<tipo>(<scope>): <gitmoji> <descripción>`.
