import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

type ExtractComponent<T> = T extends ComponentType<infer P>
  ? ComponentType<P>
  : never;

/**
 * Clean Architecture / SOLID (SRP & OCP):
 * Generic, strictly typed lazy loader for named React component exports (Zero `any`).
 * Includes single-attempt automatic reload recovery if a production deployment
 * invalidates an older chunk hash while the customer has a tab open.
 */
export function lazyNamed<T extends object, K extends keyof T>(
  factory: () => Promise<T>,
  name: K,
): LazyExoticComponent<ExtractComponent<T[K]>> {
  return lazy(async () => {
    const storageKey = `epaa_customers_chunk_retry_${String(name)}`;
    try {
      const module = await factory();
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(storageKey);
      }
      const component = module[name] as ExtractComponent<T[K]>;
      return { default: component };
    } catch (error: unknown) {
      if (
        typeof window !== 'undefined' &&
        !sessionStorage.getItem(storageKey)
      ) {
        sessionStorage.setItem(storageKey, '1');
        window.location.reload();
      }
      throw error;
    }
  });
}
