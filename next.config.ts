import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  // news and flora have their own sites now; their old pages lead there. The
  // query goes along, so a link to a day's topic and story still lands on it.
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
