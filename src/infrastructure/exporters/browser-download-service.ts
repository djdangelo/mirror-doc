import type { FileDownloader } from '@domain/contracts/file-downloader';
import {
  REVOKE_DELAY_MS,
  DOWNLOAD_LINK_REL,
} from '@infrastructure/constants/browser';

export class BrowserDownloadService implements FileDownloader {
  constructor(private readonly document: Document) {}

  download(fileName: string, blob: Blob): void {
    const url = URL.createObjectURL(blob);
    const anchor = this.document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.rel = DOWNLOAD_LINK_REL;
    anchor.hidden = true;
    this.document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, REVOKE_DELAY_MS);
  }
}
