import { ShufersalProduct, ShufersalProductSearchResponse } from '~/types';

import { shufersalSearchQueries } from './barcode';
import { findProductsByBarcodes } from './core/barcodes';
import { CookieJar } from './core/CookieJar';
import type { ProductCatalog } from './core/GrocerySession';
import { HttpStatusError, HttpTransport } from './core/HttpTransport';
import { RequestPacer } from './core/RequestPacer';
import { Product, SearchResults } from './core/types';
import {
  shufersalProductSearchResponseToSearchResults,
  shufersalProductToProduct,
} from './shufersalProducts';
import { WEBAPP_URL } from './shufersalUrls';

const DEFAULT_REQUEST_GAP_MS = 1_000;
const NOT_FOUND_STATUS = 404;

const pacer = new RequestPacer();

export interface ShufersalCatalogOptions {
  fetch?: typeof fetch;
  requestGapMs?: number;
}

export class ShufersalCatalog implements ProductCatalog {
  readonly chain = 'shufersal';
  private readonly http: HttpTransport;
  private readonly requestGapMs: number;

  constructor(options: ShufersalCatalogOptions = {}) {
    this.http = new HttpTransport(new CookieJar(), options.fetch);
    this.requestGapMs = options.requestGapMs ?? DEFAULT_REQUEST_GAP_MS;
  }

  async searchProducts(
    query: string,
    limit: number = 20,
    page: number = 0,
  ): Promise<SearchResults> {
    const searchQuery = `${encodeURIComponent(query)}:relevance`;
    const response = await this.get<ShufersalProductSearchResponse>(
      `/search/results?q=${searchQuery}&limit=${String(limit)}&page=${String(page)}`,
    );
    return shufersalProductSearchResponseToSearchResults(response);
  }

  async getProductByCode(productCode: string): Promise<Product | null> {
    try {
      const product = await this.get<ShufersalProduct>(
        `/products/${encodeURIComponent(productCode)}`,
      );
      return shufersalProductToProduct(product);
    } catch (error) {
      if (
        error instanceof HttpStatusError &&
        error.status === NOT_FOUND_STATUS
      ) {
        return null;
      }
      throw error;
    }
  }

  async getProductsByCodes(
    productCodes: string[],
  ): Promise<Map<string, Product>> {
    const found = new Map<string, Product>();
    for (const productCode of productCodes) {
      const product = await this.getProductByCode(productCode);
      if (product) {
        found.set(productCode, product);
      }
    }
    return found;
  }

  getProductsByBarcodes(barcodes: string[]): Promise<Map<string, Product>> {
    return findProductsByBarcodes(
      (query, limit) => this.searchProducts(query, limit),
      barcodes,
      shufersalSearchQueries,
    );
  }

  private async get<T>(path: string): Promise<T> {
    await pacer.wait(this.requestGapMs);
    const result = await this.http.send(
      { method: 'GET', url: `${WEBAPP_URL}${path}` },
      'json',
    );
    return result.data as T;
  }
}
