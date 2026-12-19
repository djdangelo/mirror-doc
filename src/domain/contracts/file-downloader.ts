export interface FileDownloader {
  download(fileName: string, blob: Blob): void;
}
