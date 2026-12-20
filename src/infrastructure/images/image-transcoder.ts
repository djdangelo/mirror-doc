export interface ImageTranscoder {
  toPng(data: Uint8Array, mimeType: string): Promise<Uint8Array | undefined>;
}
