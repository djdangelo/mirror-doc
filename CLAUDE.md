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
- Ningún valor visual (tipografía, tamaños, márgenes, colores, espaciados, escala de encabezados, tamaños de página, fuentes) se escribe fuera de `src/shared/constants` (`theme.ts`, `page-sizes.ts`, `font-catalog.ts`). Exportadores y vista previa leen los mismos tokens; `src/shared/theme` contiene sus tipos y las funciones derivadas.
- Prohibido duplicar lógica: si dos módulos necesitan lo mismo, se extrae.

### 3. Constantes

- Toda constante de módulo vive en la carpeta `constants/` de su capa (`src/<capa>/constants/<tema>.ts`), nunca junto al código que la usa. Fuera de `constants/`, el nivel de módulo solo declara funciones, clases, tipos e interfaces.
- Dentro de las funciones no hay literales mágicos: números distintos de `-1`, `0`, `1` y `2`, expresiones regulares, clases CSS, cabeceras, tipos MIME u opciones de librerías se nombran en `constants/`. Los literales de uniones tipadas (discriminantes, códigos de error y de advertencia) se escriben en línea.
- Excepciones: `src/main.ts` (raíz de composición) y los diccionarios `src/presentation/i18n/es.ts` y `en.ts`.

### 4. Importaciones

- Siempre por alias de capa: `@domain/...`, `@application/...`, `@infrastructure/...`, `@shared/...`, `@presentation/...` y, en los tests, `@tests/...`. Prohibidas las rutas relativas, salvo las hojas de estilo (`.css`).
- Los alias se declaran en `tsconfig.base.json` (`paths`) y en `vite.config.ts` (`resolve.alias`); deben coincidir.

### 5. Limpieza (en `src/`)

- Sin comentarios, incluidas las directivas `eslint-disable`.
- Sin código comentado.
- Sin `console.log`, `console.warn` ni `console.error`.

### 6. Errores

- Los fallos esperables se devuelven como `Result<T, ConversionError>` (`src/domain/models/result.ts`); no se lanzan excepciones entre capas.
- Las excepciones de librerías externas se capturan en `infrastructure` y se convierten en `ConversionError`.
- `presentation` muestra los errores en la UI, traducidos a partir de su `code`.

### 7. Testabilidad

- Dominio, análisis de fidelidad y adaptadores son puros y no tocan el DOM, salvo donde el contrato lo exige (descarga, lectura de archivos, red, canvas).
- Todo acceso al navegador queda detrás de un contrato de `src/domain/contracts`.

### 8. Aplicación automática

ESLint hace cumplir: `no-console`, `@typescript-eslint/no-explicit-any`, `@typescript-eslint/no-non-null-assertion`, `@typescript-eslint/no-unsafe-type-assertion`, `@typescript-eslint/no-magic-numbers`, las reglas locales `no-comments` y `constants-in-constants-folder` sobre `src/**`, y `no-restricted-imports` por capa (alias permitidos, sin rutas relativas, sin `@tests` en `src/`). Antes de dar un cambio por terminado: `npm run typecheck`, `npm run lint` y `npm run test`.

## Arquitectura

```
src/
  domain/
    constants/       valores de catálogo y del documento (formatos, páginas, fuentes, niveles)
    models/          document-ast.ts, export-options.ts, result.ts
    fidelity/        fidelity-warnings.ts
    contracts/       MarkdownParser, ImageResolver, FontProvider, DocumentExporter, FileDownloader, ExportResult,
                     SourceFileReader, PreferenceStore
  application/       ConvertMarkdownUseCase, PrepareDocumentUseCase (vista previa) y orquestación pura
    constants/       nombres de archivo exportado
  infrastructure/
    constants/       TrueType, imágenes, docx, pdf, parsers, http, navegador
    parsers/         RemarkMarkdownParser
    fidelity/        implementación de FidelityAnalyzer
    http/            fetchBytes, compartido por fuentes e imágenes
    images/          BrowserImageResolver
    fonts/           StaticFontProvider y lectura de métricas TrueType
    files/           BrowserFileReader
    storage/         LocalPreferenceStore
    exporters/       DocxExporter, PdfExporter, BrowserDownloadService
  shared/
    constants/       tokens visuales, catálogo de páginas y de fuentes, unidades
    theme/           tipos del tema y funciones derivadas (áreas, espaciado, ajuste de imágenes)
  presentation/      carga, editor, vista previa, selectores, advertencias, errores, descarga
    constants/       clases de la UI y de la vista previa, claves de preferencias, idiomas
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
