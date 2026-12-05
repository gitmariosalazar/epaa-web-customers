/**
 * BrowserLocalFilePreviewService
 *
 * Infrastructure adapter implementing ILocalFilePreviewService using browser Blob URLs.
 */
import type { ILocalFilePreviewService } from '../../domain/services/ILocalFilePreviewService';

const DEFAULT_REVOKE_DELAY_MS = 60_000;

export class BrowserLocalFilePreviewService implements ILocalFilePreviewService {
  private readonly revokeDelayMs: number;

  constructor(revokeDelayMs: number = DEFAULT_REVOKE_DELAY_MS) {
    this.revokeDelayMs = revokeDelayMs;
  }

  preview(file: File): void {
    const objectUrl = URL.createObjectURL(file);
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, this.revokeDelayMs);
  }
}

export const browserLocalFilePreviewService: ILocalFilePreviewService =
  new BrowserLocalFilePreviewService();
