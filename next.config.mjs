/** @type {import('next').NextConfig} */
const nextConfig = {
  // Locally, admin uploads of asset files go through a form submit, so this must be a little above MAX_ASSET_BYTES (src/lib/uploads.ts).
  // On Vercel big files go straight from the browser to Blob and never pass through this limit.
  experimental: { serverActions: { bodySizeLimit: "110mb" } },
};
export default nextConfig;
