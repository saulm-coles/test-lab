/** @type {import('next').NextConfig} */
const isExport = process.env.BUILD_MODE === 'export';

const nextConfig = {
  reactStrictMode: true,
  // When building the static site we output /out. The admin UI is dev-only
  // and lives under /admin, so it is never part of the export.
  output: isExport ? 'export' : undefined,
  images: {
    unoptimized: true,
  },
  // Admin-only API routes read/write the local data folder; they are guarded
  // to never run in production builds.
  experimental: {
    typedRoutes: false,
  },
};

export default nextConfig;
