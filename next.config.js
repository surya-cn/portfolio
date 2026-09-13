/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],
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
  compiler: { removeConsole: process.env.NODE_ENV === 'production' }
}
module.exports = nextConfig
