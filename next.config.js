/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],
  images: { domains: [] },
  compiler: { removeConsole: process.env.NODE_ENV === 'production' }
}
module.exports = nextConfig
