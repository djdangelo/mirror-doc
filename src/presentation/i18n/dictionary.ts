import type { FidelityIssueCode } from '../../domain/fidelity/fidelity-warnings';
import type { NodeType } from '../../domain/models/document-ast';
import type {
  ExportFormat,
  PageSizeId,
} from '../../domain/models/export-options';
import type { ConversionErrorCode } from '../../domain/models/result';

export const LANGUAGES = ['es', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

type StaticKey =
  | 'app.tagline'
  | 'app.privacy'
  | 'source.open'
  | 'source.addImages'
  | 'source.addFolder'
  | 'source.clearImages'
  | 'source.images'
  | 'source.noImages'
  | 'source.fileName'
  | 'source.pasted'
  | 'options.format'
  | 'options.pageSize'
  | 'options.font'
  | 'options.language'
  | 'export.download'
  | 'export.working'
  | 'export.done'
  | 'editor.label'
  | 'editor.placeholder'
  | 'preview.label'
  | 'preview.empty'
  | 'warnings.title'
  | 'warnings.none'
  | 'warnings.reference'
  | 'severity.info'
  | 'severity.warning'
  | 'error.title'
  | 'error.dismiss';

export type MessageKey =
  | StaticKey
  | `format.${ExportFormat}`
  | `pageSize.${PageSizeId}`
  | `language.${Language}`
  | `warning.${FidelityIssueCode}`
  | `error.${ConversionErrorCode}`
  | `node.${NodeType}`;

export type Dictionary = Readonly<Record<MessageKey, string>>;

export type MessageParams = Readonly<Record<string, string>>;
