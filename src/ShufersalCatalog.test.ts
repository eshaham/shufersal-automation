import fs from 'fs';
import path from 'path';

import { createProductCatalog } from './catalogs';
import { RamiLevyCatalog } from './rami-levy/RamiLevyCatalog';
import { ShufersalCatalog } from './ShufersalCatalog';

function fixture(name: string): string {
  return fs.readFileSync(
    path.join(__dirname, 'fixtures', 'catalog', `${name}.json`),
    'utf8',
  );
}

function jsonResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function createCatalog(route: (url: string) => Response) {
  const urls: string[] = [];
  const headers: Array<Record<string, string>> = [];
  const fetchMock = jest.fn((input: URL, init?: RequestInit) => {
    urls.push(input.toString());
    headers.push(init?.headers as Record<string, string>);
    return Promise.resolve(route(input.toString()));
  });
  const catalog = new ShufersalCatalog({
    fetch: fetchMock as typeof fetch,
    requestGapMs: 0,
  });
  return { catalog, urls, headers };
}

describe('ShufersalCatalog', () => {
  it('searches without a login', async () => {
    const { catalog, urls, headers } = createCatalog(() =>
      jsonResponse(fixture('search')),
    );

    const results = await catalog.searchProducts('חלב', 2);

    expect(urls[0]).toBe(
      `https://www.shufersal.co.il/online/he/search/results?q=${encodeURIComponent('חלב')}:relevance&limit=2&page=0`,
    );
    expect(headers[0]['cookie']).toBeUndefined();
    expect(results.results).toHaveLength(2);
    expect(results.results[0].code).toMatch(/^P_/);
    expect(results.totalResults).toBeGreaterThan(2);
  });

  it('looks a product up by code', async () => {
    const { catalog } = createCatalog(() => jsonResponse(fixture('product')));

    const product = await catalog.getProductByCode('P_522319');

    expect(product).toMatchObject({
      code: 'P_522319',
      inStock: true,
      barcode: '7290000522319',
    });
  });

  it('returns null for a product Shufersal does not have', async () => {
    const { catalog } = createCatalog(() => jsonResponse('{}', 404));

    expect(await catalog.getProductByCode('P_0')).toBeNull();
  });
});

describe('createProductCatalog', () => {
  it('creates the catalog of the given chain', () => {
    expect(createProductCatalog('shufersal')).toBeInstanceOf(ShufersalCatalog);
    const ramiLevy = createProductCatalog('rami-levy', { storeId: '412' });
    expect(ramiLevy).toBeInstanceOf(RamiLevyCatalog);
    expect(ramiLevy.chain).toBe('rami-levy');
  });
});
