import type {
  ConvertMarkdownRequest,
  ConvertMarkdownUseCase,
} from '../application/convert-markdown-use-case';
import type {
  PrepareDocumentRequest,
  PrepareDocumentUseCase,
} from '../application/prepare-document';
import type { FileDownloader } from '../domain/contracts/file-downloader';
import type { SessionFile } from '../domain/contracts/image-resolver';
import type { PreferenceStore } from '../domain/contracts/preference-store';
import type { SourceFileReader } from '../domain/contracts/source-file-reader';
import type { ExportOptions } from '../domain/models/export-options';
import { createElement } from './dom/create-element';
import { Debouncer, type Timers } from './debouncer';
import type { Language } from './i18n/dictionary';
import { initialLanguage, saveLanguage } from './i18n/language';
import { Localizer } from './i18n/localizer';
import {
  loadExportOptions,
  saveExportOptions,
} from './preferences/export-preferences';
import { listenForDroppedFiles } from './session/drop-zone';
import {
  type PickedFile,
  mergeSessionFiles,
  readPickedFiles,
} from './session/picked-files';
import { editorView } from './views/editor-view';
import { headerView } from './views/header-view';
import { optionsView } from './views/options-view';
import { type PreviewDependencies, previewView } from './views/preview-view';
import { sourceView } from './views/source-view';
import { statusView } from './views/status-view';
import { warningsView } from './views/warnings-view';

const PREVIEW_DELAY_MS = 250;

export interface AppDependencies {
  readonly document: Document;
  readonly prepare: Pick<PrepareDocumentUseCase, 'execute'>;
  readonly convert: Pick<ConvertMarkdownUseCase, 'execute'>;
  readonly downloader: FileDownloader;
  readonly fileReader: SourceFileReader;
  readonly preferences: PreferenceStore;
  readonly preview: PreviewDependencies;
  readonly timers: Timers;
  readonly navigatorLanguage: string;
}

interface AppState {
  markdown: string;
  sourceFileName: string | undefined;
  sessionFiles: readonly SessionFile[];
  options: ExportOptions;
  busy: boolean;
}

export class MirrorDocApp {
  private readonly state: AppState;
  private readonly localizer: Localizer;
  private readonly debouncer: Debouncer;
  private previewRun = 0;

  private readonly editor;
  private readonly source;
  private readonly options;
  private readonly preview;
  private readonly warnings;
  private readonly status;

  constructor(private readonly dependencies: AppDependencies) {
    const { document, preferences } = dependencies;
    this.state = {
      markdown: '',
      sourceFileName: undefined,
      sessionFiles: [],
      options: loadExportOptions(preferences),
      busy: false,
    };
    this.localizer = new Localizer(
      initialLanguage(preferences, dependencies.navigatorLanguage),
    );
    this.debouncer = new Debouncer(dependencies.timers, PREVIEW_DELAY_MS);
    this.editor = editorView(document, this.localizer, (markdown) => {
      this.onMarkdown(markdown);
    });
    this.source = sourceView(document, this.localizer, {
      onFiles: (files) => void this.onFiles(files),
      onClearImages: () => {
        this.onClearImages();
      },
    });
    this.options = optionsView(document, this.localizer, this.state.options, {
      onOptions: (options) => {
        this.onOptions(options);
      },
      onDownload: () => void this.download(),
    });
    this.preview = previewView(document, this.localizer, dependencies.preview);
    this.warnings = warningsView(document, this.localizer);
    this.status = statusView(document, this.localizer);
  }

  mount(root: HTMLElement): void {
    const { document } = this.dependencies;
    const header = headerView(document, this.localizer, (language) => {
      this.onLanguage(language);
    });
    const main = createElement(document, 'main', {
      className: 'flex flex-1 flex-col gap-4 p-6',
    });
    const toolbar = createElement(document, 'div', {
      className: 'flex flex-wrap items-end justify-between gap-4',
    });
    toolbar.append(this.source.element, this.options.element);
    const columns = createElement(document, 'div', {
      className: 'grid flex-1 gap-6 lg:grid-cols-2',
    });
    const left = createElement(document, 'div', {
      className: 'flex min-h-0 flex-col gap-4',
    });
    left.append(this.editor.element, this.warnings.element);
    columns.append(left, this.preview.element);
    main.append(toolbar, this.status.element, columns);
    root.className = 'flex min-h-screen flex-col bg-slate-50';
    root.replaceChildren(header, main);
    listenForDroppedFiles(document, (files) => void this.onFiles(files));
    void this.refreshPreview();
  }

  private request(): PrepareDocumentRequest {
    return {
      rawMarkdown: this.state.markdown,
      sessionFiles: this.state.sessionFiles,
      options: this.state.options,
    };
  }

  private onMarkdown(markdown: string): void {
    this.state.markdown = markdown;
    this.debouncer.schedule(() => void this.refreshPreview());
  }

  private async onFiles(files: readonly PickedFile[]): Promise<void> {
    const content = await readPickedFiles(this.dependencies.fileReader, files);
    if (content.markdown !== undefined) {
      this.state.markdown = content.markdown.text;
      this.state.sourceFileName = content.markdown.name;
      this.editor.setValue(content.markdown.text);
      this.source.setSource(content.markdown.name);
    }
    this.state.sessionFiles = mergeSessionFiles(
      this.state.sessionFiles,
      content.sessionFiles,
    );
    this.source.setImageCount(this.state.sessionFiles.length);
    this.status.failed(content.errors);
    await this.refreshNow();
  }

  private onClearImages(): void {
    this.state.sessionFiles = [];
    this.source.setImageCount(0);
    void this.refreshNow();
  }

  private onOptions(options: ExportOptions): void {
    this.state.options = options;
    saveExportOptions(this.dependencies.preferences, options);
    void this.refreshNow();
  }

  private onLanguage(language: Language): void {
    saveLanguage(this.dependencies.preferences, language);
    this.localizer.setLanguage(language);
  }

  private refreshNow(): Promise<void> {
    this.debouncer.cancel();
    return this.refreshPreview();
  }

  private async refreshPreview(): Promise<void> {
    this.previewRun += 1;
    const run = this.previewRun;
    const prepared = await this.dependencies.prepare.execute(this.request());
    if (run !== this.previewRun) {
      return;
    }
    this.preview.show(prepared.document, prepared.images, this.state.options);
    this.warnings.show(prepared.warnings);
  }

  private async download(): Promise<void> {
    if (this.state.busy) {
      return;
    }
    this.setBusy(true);
    this.status.clear();
    const request: ConvertMarkdownRequest = {
      ...this.request(),
      ...(this.state.sourceFileName === undefined
        ? {}
        : { sourceFileName: this.state.sourceFileName }),
    };
    const result = await this.dependencies.convert.execute(request);
    this.setBusy(false);
    if (!result.ok) {
      this.status.failed([result.error]);
      return;
    }
    this.dependencies.downloader.download(
      result.value.fileName,
      result.value.blob,
    );
    this.warnings.show(result.value.warnings);
    this.status.done(result.value.fileName);
  }

  private setBusy(busy: boolean): void {
    this.state.busy = busy;
    this.options.setBusy(busy);
  }
}
