import type { Product } from '@/products/types';
import { flora } from '@/products/flora/meta';
import { torta } from '@/products/torta/meta';
import { news } from '@/products/news/meta';

/** The products on the home page, in order. Each has its own page under /projects, or its own site. */
export const products: Product[] = [torta, flora, news];
