import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  // The news and flora paths redirect to their own sites, keeping the query.
  async redirects() {
    return [
      {
        source: '/projects/news',
        destination: 'https://news.binarygarden.com/',
        permanent: false,
      },
      {
        source: '/projects/news/:date',
        destination: 'https://news.binarygarden.com/:date',
        permanent: false,
      },
      {
        source: '/projects/flora',
        destination: 'https://flora.binarygarden.com/',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
