/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_E2E: process.env.NEXT_PUBLIC_E2E || '',
  },
  transpilePackages: [
    'three',
    '@react-three/fiber',
    '@react-three/drei',
    '@react-three/rapier',
    '@react-three/postprocessing',
    'postprocessing',
    'detect-gpu',
  ],
  images: { 
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'wlretcbbvxcrhlbvytoa.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  compiler: { removeConsole: process.env.NODE_ENV === 'production' },
  // The fun site (3D world + classic) moved under /fun; / is reserved for the production portfolio.
  // Temporary (307) redirects keep old links working. /classic/privacy and /sys-override stay put.
  async redirects() {
    const temp = (source, destination) => ({ source, destination, permanent: false });
    return [
      temp('/world', '/fun/world'),
      temp('/classic', '/fun/classic'),
      // Everything under /classic except the fixed privacy URL
      temp('/classic/:path((?!privacy(?:/|$)).*)', '/fun/classic/:path'),
      // /about, /projects and /contact are now the production portfolio's own pages.
      // Old /products links go to the new /projects. The games log was retired: its old URLs land on the classic site.
      temp('/products', '/projects'),
      temp('/games', '/fun/classic'),
      temp('/fun/games', '/fun/classic'),
      temp('/fun/classic/games', '/fun/classic'),
      temp('/sys-override/games', '/sys-override/login'),
      // Single canonical privacy URL (no ReflexOS chrome)
      temp('/fun/classic/privacy', '/classic/privacy'),
    ];
  },
  async headers() {
    return [
      {
        source: '/classic/privacy',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow, noarchive',
          },
        ],
      },
      {
        source: '/classic/privacy/',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow, noarchive',
          },
        ],
      },
    ];
  },
};
module.exports = nextConfig;
