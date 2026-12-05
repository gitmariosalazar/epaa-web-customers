/**
 * ILocalFilePreviewService
 *
 * Domain port for previewing a locally selected File before upload.
 */
export interface ILocalFilePreviewService {
  preview(file: File): void;
}
