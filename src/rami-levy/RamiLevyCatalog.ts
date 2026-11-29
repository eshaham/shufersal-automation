import { findProductsByBarcodes } from '../core/barcodes';
import { CookieJar } from '../core/CookieJar';
import type { ProductCatalog } from '../core/GrocerySession';
import { HttpTransport } from '../core/HttpTransport';
import { RequestPacer } from '../core/RequestPacer';
import { Product, SearchResults } from '../core/types';
import { ramiLevyProductToProduct } from './mappers';
import { RamiLevyCatalogResponse } from './types';

export const RAMI_LEVY_SITE_URL = 'https://www.rami-levy.co.il';
export const RAMI_LEVY_DEFAULT_STORE_ID = '331';

const CATALOG_URL = `${RAMI_LEVY_SITE_URL}/api/catalog`;
const DEFAULT_REQUEST_GAP_MS = 1_500;

const pacer = new RequestPacer();

export interface RamiLevyCatalogOptions {
  storeId?: string;
  fetch?: typeof fetch;
  requestGapMs?: number;
}

export class RamiLevyCatalog implements ProductCatalog {
  readonly chain = 'rami-levy';
  readonly storeId: string;
  private readonly http: HttpTransport;
  private readonly requestGapMs: number;

  constructor(options: RamiLevyCatalogOptions = {}) {
    this.storeId = options.storeId ?? RAMI_LEVY_DEFAULT_STORE_ID;
    this.http = new HttpTransport(new CookieJar(), options.fetch);
    this.requestGapMs = options.requestGapMs ?? DEFAULT_REQUEST_GAP_MS;
  }

  async searchProducts(
    query: string,
    limit: number = 20,
    page: number = 0,
  ): Promise<SearchResults> {
    const response = await this.post({
      q: query,
      store: this.storeId,
      aggs: 0,
      size: limit,
      from: page * limit,
    });
    return {
      results: response.data.map((product) =>
        ramiLevyProductToProduct(product, this.storeId),
      ),
      totalResults: response.total,
      currentPage: page,
      totalPages: Math.ceil(response.total / limit),
      pageSize: limit,
    };
  }

  async getProductsByCodes(
    productCodes: string[],
  ): Promise<Map<string, Product>> {
    if (productCodes.length === 0) {
      return new Map();
    }
    const response = await this.post({
      store: this.storeId,
      items: productCodes.join(','),
      size: productCodes.length,
    });
    return new Map(
      response.data.map((product) => [
        String(product.id),
        ramiLevyProductToProduct(product, this.storeId),
      ]),
    );
  }

  async getProductByCode(productCode: string): Promise<Product | null> {
    const products = await this.getProductsByCodes([productCode]);
    return products.get(productCode) ?? null;
  }

  getProductsByBarcodes(barcodes: string[]): Promise<Map<string, Product>> {
    return findProductsByBarcodes(
      (query, limit) => this.searchProducts(query, limit),
      barcodes,
      (barcode) => [barcode.replace(/^0+/, '')],
    );
  }

  private async post(body: unknown): Promise<RamiLevyCatalogResponse> {
    await pacer.wait(this.requestGapMs);
    const result = await this.http.send(
      { method: 'POST', url: CATALOG_URL, body, headers: { Locale: 'he' } },
      'json',
    );
    return result.data as RamiLevyCatalogResponse;
  }
}
