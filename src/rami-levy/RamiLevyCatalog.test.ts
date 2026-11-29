import fs from 'fs';
import path from 'path';

import { RamiLevyCatalog } from './RamiLevyCatalog';

function catalogResponse(): Response {
  return new Response(
    fs.readFileSync(
      path.join(__dirname, 'fixtures', 'catalog-search.json'),
      'utf8',
    ),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

function createCatalog(requestGapMs: number, storeId?: string) {
  const bodies: unknown[] = [];
  const fetchMock = jest.fn((_input: URL, init?: RequestInit) => {
    bodies.push(JSON.parse(init?.body as string));
    return Promise.resolve(catalogResponse());
  });
  const catalog = new RamiLevyCatalog({
    storeId,
    requestGapMs,
    fetch: fetchMock as typeof fetch,
  });
  return { catalog, bodies, fetchMock };
}

describe('RamiLevyCatalog', () => {
  it('searches a store without a login', async () => {
    const { catalog, bodies, fetchMock } = createCatalog(0, '412');

    const { results } = await catalog.searchProducts('חלב', 3);

    expect(results.length).toBeGreaterThan(0);
    expect(bodies[0]).toMatchObject({ q: 'חלב', store: '412', size: 3 });
    const headers = fetchMock.mock.calls[0][1]?.headers as Record<
      string,
      string
    >;
    expect(headers['EcomToken']).toBeUndefined();
  });

  it('uses the default store when none is given', async () => {
    const { catalog, bodies } = createCatalog(0);

    await catalog.searchProducts('חלב');

    expect(bodies[0]).toMatchObject({ store: '331' });
  });

  it('spaces out requests so Rami Levy does not block them', async () => {
    const { catalog } = createCatalog(100);

    const started = Date.now();
    await Promise.all([
      catalog.searchProducts('חלב'),
      catalog.searchProducts('לחם'),
      catalog.searchProducts('ביצים'),
    ]);

    expect(Date.now() - started).toBeGreaterThanOrEqual(190);
  });
});
