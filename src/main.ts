import './styles.css';
import { CachingImageResolver } from '@application/caching-image-resolver';
import { ConvertMarkdownUseCase } from '@application/convert-markdown-use-case';
import { PrepareDocumentUseCase } from '@application/prepare-document';
import { BrowserDownloadService } from '@infrastructure/exporters/browser-download-service';
import { DocxExporter } from '@infrastructure/exporters/docx/docx-exporter';
import { PdfExporter } from '@infrastructure/exporters/pdf/pdf-exporter';
import { FontGlyphCoverageAnalyzer } from '@infrastructure/fidelity/font-glyph-coverage-analyzer';
import { StructuralFidelityAnalyzer } from '@infrastructure/fidelity/structural-fidelity-analyzer';
import { BrowserFileReader } from '@infrastructure/files/browser-file-reader';
import { StaticFontProvider } from '@infrastructure/fonts/static-font-provider';
import type { HttpFetch } from '@infrastructure/http/fetch-bytes';
import { BrowserImageResolver } from '@infrastructure/images/browser-image-resolver';
import { CanvasImageTranscoder } from '@infrastructure/images/canvas-image-transcoder';
import { ImageNormalizer } from '@infrastructure/images/image-normalizer';
import { RemarkMarkdownParser } from '@infrastructure/parsers/remark-markdown-parser';
import { LocalPreferenceStore } from '@infrastructure/storage/local-preference-store';
import { MirrorDocApp } from '@presentation/app';
import { APP_ROOT_ID } from '@presentation/constants/app';
import {
  PreviewFontLoader,
  documentFontRegistry,
} from '@presentation/preview/preview-fonts';
import { PreviewImageUrls } from '@presentation/preview/preview-image-urls';
import { PreviewRenderer } from '@presentation/preview/preview-renderer';

const root = document.getElementById(APP_ROOT_ID);
const baseUrl = new URL(import.meta.env.BASE_URL, document.baseURI).href;
const fetcher: HttpFetch = (url, init) => fetch(url, init);

const parser = new RemarkMarkdownParser();
const fidelityAnalyzer = new StructuralFidelityAnalyzer();
const imageResolver = new CachingImageResolver(
  new BrowserImageResolver(
    fetcher,
    new ImageNormalizer(new CanvasImageTranscoder(document)),
  ),
);

const app = new MirrorDocApp({
  document,
  prepare: new PrepareDocumentUseCase({
    parser,
    imageResolver,
    fidelityAnalyzer,
  }),
  convert: new ConvertMarkdownUseCase({
    parser,
    imageResolver,
    fidelityAnalyzer,
    glyphCoverageAnalyzer: new FontGlyphCoverageAnalyzer(),
    fontProvider: new StaticFontProvider(baseUrl, fetcher),
    exporters: [new DocxExporter(), new PdfExporter()],
  }),
  downloader: new BrowserDownloadService(document),
  fileReader: new BrowserFileReader(),
  preferences: new LocalPreferenceStore(localStorage),
  preview: {
    renderer: new PreviewRenderer(document),
    fonts: new PreviewFontLoader(documentFontRegistry(document.fonts), baseUrl),
    imageUrls: new PreviewImageUrls({
      create: (blob) => URL.createObjectURL(blob),
      revoke: (url) => {
        URL.revokeObjectURL(url);
      },
    }),
  },
  timers: {
    set: (task, delayMs) => window.setTimeout(task, delayMs),
    clear: (handle) => {
      window.clearTimeout(handle);
    },
  },
  navigatorLanguage: navigator.language,
});

if (root !== null) {
  app.mount(root);
}
