import {
  ShufersalBase,
  ShufersalProduct,
  ShufersalProductImage,
  ShufersalProductSearchResponse,
  ShufersalProductSearchResult,
  ShufersalSellingMethod,
} from '~/types';

import { barcodeFromShufersalCode } from './barcode';
import { parsePackSize } from './core/packSize';
import { Product, SearchResults, SellingMethod } from './core/types';

function stripCategoryCodePrefix(
  category: ShufersalBase | null,
): ShufersalBase | null {
  if (!category) {
    return null;
  }

  const name = category.name.replace(/^\d+-/, '');

  return {
    code: category.code,
    name,
  };
}

function toSellingMethod(code: string | undefined): SellingMethod {
  return code === ShufersalSellingMethod.Weight
    ? SellingMethod.Weight
    : SellingMethod.Unit;
}

function extractImageUrl(images?: ShufersalProductImage[]): string | undefined {
  if (!images || images.length === 0) {
    return undefined;
  }

  const largeImage = images.find(
    (img) => img.format === 'large' && img.galleryIndex === 0,
  );

  return largeImage?.url;
}

function shufersalProductSearchResultToProduct(
  result: ShufersalProductSearchResult,
): Product {
  const sellingMethod = toSellingMethod(result.sellingMethod?.code);

  const mainCategory = stripCategoryCodePrefix(result.commercialCategoryGroup);
  const subCategory = stripCategoryCodePrefix(
    result.commercialCategorySubGroup,
  );

  const promotionCodes =
    result.promotionCodes?.filter(Boolean) ??
    result.promotions?.filter(Boolean) ??
    [];

  const effectivePrice = result.effectivePrice ?? result.price.value;

  return {
    code: result.code,
    name: result.name,
    description: result.description,
    brand: result.brand,
    mainCategory,
    subCategory,
    sellingMethod,
    imageUrl: extractImageUrl(result.images),
    inStock: result.stock.stockLevelStatus.code === 'inStock',
    purchasable: result.purchasable ?? true,
    price: effectivePrice,
    formattedPrice: result.price.formattedValue,
    priceWithoutDiscount: result.price.value,
    depositPrice: result.depositPrice ?? undefined,
    promotionCodes,
    barcode: barcodeFromShufersalCode(result.code),
    rawData: result,
  };
}

export function shufersalProductSearchResponseToSearchResults(
  response: ShufersalProductSearchResponse,
): SearchResults {
  return {
    results: response.results.map(shufersalProductSearchResultToProduct),
    totalResults: response.pagination.totalNumberOfResults,
    currentPage: response.pagination.currentPage,
    totalPages: response.pagination.numberOfPages,
    pageSize: response.pagination.pageSize,
  };
}

export function shufersalProductToProduct(product: ShufersalProduct): Product {
  return {
    code: product.code,
    name: product.name,
    description: product.description,
    brand: product.brand,
    mainCategory: stripCategoryCodePrefix(product.commercialCategoryGroup),
    subCategory: stripCategoryCodePrefix(product.commercialCategorySubGroup),
    sellingMethod: toSellingMethod(product.sellingMethod.code),
    imageUrl: extractImageUrl(product.images),
    inStock: product.stock.stockLevelStatus.code === 'inStock',
    purchasable: product.showOnSite || product.showOnMobile,
    price: product.effectivePrice,
    formattedPrice: product.price.formattedValue,
    priceWithoutDiscount: product.price.value,
    depositPrice: product.depositPrice ?? undefined,
    promotionCodes: product.promotionCodes,
    barcode: barcodeFromShufersalCode(product.code),
    packSize: parsePackSize(product.unitDescription),
    rawData: product,
  };
}
