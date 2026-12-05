/**
 * IDocumentFileValidator
 *
 * Domain port for validating candidate document files against requirement constraints.
 */
import type {
  DocumentFileConstraints,
  DocumentFileDescriptor,
  DocumentValidationResult
} from '../models/DocumentUpload';

export interface IDocumentFileValidator {
  validate(
    file: DocumentFileDescriptor,
    constraints: DocumentFileConstraints
  ): DocumentValidationResult;
}
