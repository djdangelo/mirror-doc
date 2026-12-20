import type {
  ImageResolver,
  ResolvedImage,
  SessionFile,
} from '@domain/contracts/image-resolver';
import type { MarkdownParser } from '@domain/contracts/markdown-parser';
import type {
  FidelityAnalyzer,
  FidelityWarning,
} from '@domain/fidelity/fidelity-warnings';
import type { DocumentModel } from '@domain/models/document-ast';
import type { ExportOptions } from '@domain/models/export-options';
import { collectImageSources } from '@application/collect-image-sources';
import { resolveImages } from '@application/resolve-images';

export interface PrepareDocumentRequest {
  readonly rawMarkdown: string;
  readonly sessionFiles: readonly SessionFile[];
  readonly options: ExportOptions;
}

export interface PrepareDocumentDependencies {
  readonly parser: MarkdownParser;
  readonly imageResolver: ImageResolver;
  readonly fidelityAnalyzer: FidelityAnalyzer;
}

export interface PreparedDocument {
  readonly document: DocumentModel;
  readonly images: ReadonlyMap<string, ResolvedImage>;
  readonly warnings: readonly FidelityWarning[];
}

export class PrepareDocumentUseCase {
  constructor(private readonly dependencies: PrepareDocumentDependencies) {}

  async execute(request: PrepareDocumentRequest): Promise<PreparedDocument> {
    const parsed = this.dependencies.parser.parse(request.rawMarkdown);
    const { document } = parsed;
    const resolved = await resolveImages(
      this.dependencies.imageResolver,
      collectImageSources(document),
      request.sessionFiles,
    );
    const structural = this.dependencies.fidelityAnalyzer.analyze(
      document,
      request.options,
    );
    return {
      document,
      images: resolved.images,
      warnings: [
        ...parsed.warnings,
        ...resolved.warnings,
        ...structural.warnings,
      ],
    };
  }
}
