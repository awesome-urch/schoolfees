/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['localhost'],
  },
  async redirects() {
    return [
      {
        source: '/dashboard/classes',
        destination: '/dashboard/academics',
        permanent: true,
      },
    ]
  },
}

module.exports = nextConfig
