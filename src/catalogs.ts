import type { CatalogChain, ProductCatalog } from './core/GrocerySession';
import { RamiLevyCatalog } from './rami-levy/RamiLevyCatalog';
import { ShufersalCatalog } from './ShufersalCatalog';

export interface ProductCatalogOptions {
  storeId?: string;
  fetch?: typeof fetch;
  requestGapMs?: number;
}

export function createProductCatalog(
  chain: CatalogChain,
  options: ProductCatalogOptions = {},
): ProductCatalog {
  if (chain === 'rami-levy') {
    return new RamiLevyCatalog(options);
  }
  return new ShufersalCatalog(options);
}
