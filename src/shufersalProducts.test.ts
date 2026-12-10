import fs from 'fs';
import path from 'path';

import {
  ShufersalProduct,
  ShufersalProductSearchResponse,
  ShufersalSellingMethod,
} from '~/types';

import { SellingMethod } from './core/types';
import {
  shufersalProductSearchResponseToSearchResults,
  shufersalProductToProduct,
} from './shufersalProducts';

function fixture(name: string): unknown {
  return JSON.parse(
    fs.readFileSync(
      path.join(__dirname, 'fixtures', 'catalog', `${name}.json`),
      'utf8',
    ),
  );
}

function productSoldBy(code: ShufersalSellingMethod): ShufersalProduct {
  const product = fixture('product') as ShufersalProduct;
  product.sellingMethod = { ...product.sellingMethod, code };
  return product;
}

function searchResultSoldBy(code: ShufersalSellingMethod): SellingMethod {
  const response = fixture('search') as ShufersalProductSearchResponse;
  response.results = [
    {
      ...response.results[0],
      sellingMethod: { code, type: 'SellingMethodEnum' },
    },
  ];
  return shufersalProductSearchResponseToSearchResults(response).results[0]
    .sellingMethod;
}

describe('selling method of a product', () => {
  it.each([
    [ShufersalSellingMethod.Unit, SellingMethod.Unit],
    [ShufersalSellingMethod.Package, SellingMethod.Unit],
    [ShufersalSellingMethod.Weight, SellingMethod.Weight],
  ])('maps %s on a product page to %s', (code, expected) => {
    expect(shufersalProductToProduct(productSoldBy(code)).sellingMethod).toBe(
      expected,
    );
  });

  it.each([
    [ShufersalSellingMethod.Unit, SellingMethod.Unit],
    [ShufersalSellingMethod.Package, SellingMethod.Unit],
    [ShufersalSellingMethod.Weight, SellingMethod.Weight],
  ])('maps %s in search results to %s', (code, expected) => {
    expect(searchResultSoldBy(code)).toBe(expected);
  });
});
