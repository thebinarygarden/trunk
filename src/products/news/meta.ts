import { IconNews } from '@binarygarden/flora/icons';
import type { Product } from '@/products/types';

// no hue: news is binary garden's own, so it stays monochrome
export const news: Product = {
  slug: 'news',
  url: 'https://news.binarygarden.com',
  name: 'news',
  skills: ['Python', 'Claude', 'Cloud Run'],
  isLive: true,
  logo: IconNews,
};
