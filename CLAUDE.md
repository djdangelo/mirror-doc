# mirror-doc

Aplicación web estática que convierte Markdown (`.md`) a `.docx` y `.pdf` con la máxima fidelidad estructural y visual. Corre 100% en el navegador, sin backend, y se despliega en GitHub Pages.

## Stack

- TypeScript sin framework de UI, con `strict: true`, `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`.
- HTML5 + Tailwind CSS v4 (`@tailwindcss/vite`).
- Vite con `base: './'`.
- Markdown: `unified` + `remark-parse` + `remark-gfm` + `remark-frontmatter`, y `yaml` para el front-matter, detrás de `MarkdownParser`.
- `.docx`: `docx`, detrás de `DocumentExporter`.
- `.pdf`: `jspdf`, detrás de `DocumentExporter`. Prohibido generar el PDF a partir de capturas (`html2canvas` o similares): el texto debe quedar seleccionable.
- Tests: Vitest, en `tests/` replicando la estructura de `src/`.
- Calidad: ESLint (`typescript-eslint` `strictTypeChecked`) + Prettier (`singleQuote: true`).
- Gestor de paquetes: npm.
- Despliegue: GitHub Actions (`.github/workflows/deploy.yml`) a GitHub Pages en cada push a `main`, tras pasar `typecheck`, `lint`, `test` y `build`.

## Estándar de código

Las reglas de limpieza (sección 3) aplican a todo lo que está en `src/`. Los archivos de configuración de la raíz y `tests/` pueden llevar comentarios; el resto de reglas aplica en todos lados.

### 1. Tipado estricto

- Prohibido `any`, explícito o implícito.
- Prohibidas las aserciones de tipo inseguras (`as Tipo`, `!`) sin validación previa. Para estrechar un tipo se usa un type guard o una comprobación en tiempo de ejecución. `as const` está permitido.
- Los tipos de dominio son uniones discriminadas por `type` (o `status`, `ok`) y todas sus propiedades son `readonly`; los arreglos, `readonly T[]`; los mapas, `ReadonlyMap`.
- Las uniones y alias se declaran con `type`; los contratos y objetos con forma fija, con `interface`.
- Las propiedades opcionales se omiten, no se asignan a `undefined` (`exactOptionalPropertyTypes`).
- El acceso por índice devuelve `T | undefined` (`noUncheckedIndexedAccess`) y se maneja explícitamente.

### 2. SOLID y DRY

- Una responsabilidad por módulo y por función. Parseo, estilos, generación del archivo, descarga y manipulación de UI nunca conviven en la misma función.
- Los exportadores implementan `DocumentExporter` y trabajan sobre `DocumentModel`, nunca sobre Markdown crudo ni sobre el mdast de remark.
- Agregar un formato de exportación nuevo se hace con una implementación nueva de `DocumentExporter`, sin modificar las existentes.
- Ningún valor visual (tipografía, tamaños, márgenes, colores, espaciados, escala de encabezados, tamaños de página, fuentes) se escribe fuera de `src/shared/theme`. Exportadores y vista previa leen los mismos tokens.
- Prohibido duplicar lógica: si dos módulos necesitan lo mismo, se extrae.

### 3. Limpieza (en `src/`)

- Sin comentarios, incluidas las directivas `eslint-disable`.
- Sin código comentado.
- Sin `console.log`, `console.warn` ni `console.error`.

### 4. Errores

- Los fallos esperables se devuelven como `Result<T, ConversionError>` (`src/domain/models/result.ts`); no se lanzan excepciones entre capas.
- Las excepciones de librerías externas se capturan en `infrastructure` y se convierten en `ConversionError`.
- `presentation` muestra los errores en la UI, traducidos a partir de su `code`.

### 5. Testabilidad

- Dominio, análisis de fidelidad y adaptadores son puros y no tocan el DOM, salvo donde el contrato lo exige (descarga, lectura de archivos, red, canvas).
- Todo acceso al navegador queda detrás de un contrato de `src/domain/contracts`.

### 6. Aplicación automática

ESLint hace cumplir: `no-console`, `@typescript-eslint/no-explicit-any`, `@typescript-eslint/no-non-null-assertion`, `@typescript-eslint/no-unsafe-type-assertion`, la regla local `no-comments` sobre `src/**` y `no-restricted-imports` por capa. Antes de dar un cambio por terminado: `npm run typecheck`, `npm run lint` y `npm run test`.

## Arquitectura

```
src/
  domain/
    models/          document-ast.ts, export-options.ts, result.ts
    fidelity/        fidelity-warnings.ts
    contracts/       MarkdownParser, ImageResolver, FontProvider, DocumentExporter, FileDownloader, ExportResult,
                     SourceFileReader, PreferenceStore
  application/       ConvertMarkdownUseCase, PrepareDocumentUseCase (vista previa) y orquestación pura
  infrastructure/
    parsers/         RemarkMarkdownParser
    fidelity/        implementación de FidelityAnalyzer
    http/            fetchBytes, compartido por fuentes e imágenes
    images/          BrowserImageResolver
    fonts/           StaticFontProvider y lectura de métricas TrueType
    files/           BrowserFileReader
    storage/         LocalPreferenceStore
    exporters/       DocxExporter, PdfExporter, BrowserDownloadService
  shared/theme/      tokens visuales, catálogo de páginas y de fuentes
  presentation/      carga, editor, vista previa, selectores, advertencias, errores, descarga
    i18n/            diccionarios es y en
  main.ts            raíz de composición
public/fonts/        TTF de las fuentes del catálogo
tests/               misma estructura que src/
```

Dirección de dependencias:

| Capa | Puede importar de |
|---|---|
| `domain` | nada (ni librerías externas) |
| `shared` | `domain` |
| `application` | `domain`, `shared` |
| `infrastructure` | `domain`, `shared` |
| `presentation` | `application`, `domain`, `shared` (nunca `infrastructure`) |
| `main.ts` | todas |

## Convenciones de nombres

- Archivos y carpetas: `kebab-case` (`document-ast.ts`, `docx-exporter.ts`).
- Tipos, interfaces y clases: `PascalCase` (`DocumentModel`, `DocxExporter`, `ConvertMarkdownUseCase`).
- Discriminantes de nodos: literales en `camelCase` (`'inlineCode'`, `'codeBlock'`, `'footnoteReference'`).
- Identificadores de catálogo: `kebab-case` (`'liberation-sans'`, `'a4'`).
- Códigos de advertencia y de error: `SCREAMING_SNAKE_CASE` (`'LOCAL_IMAGE_PATH_UNRESOLVED'`, `'EXPORT_FAILED'`).

## Fidelidad

- Lo que no se puede reproducir igual en el formato destino se simplifica y se reporta con un `FidelityWarning`. Nunca se descarta contenido en silencio.
- La vista previa se renderiza desde el `DocumentModel` con APIs del DOM; prohibido `innerHTML` con contenido del usuario.
- El HTML crudo del Markdown nunca se interpreta: `<br>` → `lineBreak`; el resto se muestra literal como código.

## i18n

- Idiomas `es` y `en`. Toda cadena visible de la UI sale de los diccionarios de `src/presentation/i18n/`.
- El dominio no contiene textos para el usuario; advertencias y errores se traducen en `presentation` a partir de su `code`.
- Los documentos exportados no contienen textos generados por la aplicación.

## Commits

Usa la skill `commit` (`.claude/skills/commit/SKILL.md`).
