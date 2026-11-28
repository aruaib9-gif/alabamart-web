/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.amazonaws.com" },
      { protocol: "https", hostname: "**.alabamarketplace.ng" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "placehold.co" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  // Links in old emails, ads and bookmarks.
  async redirects() {
    return [
      { source: "/seller/corporate", destination: "/sell/store", permanent: false },
      { source: "/seller_signup", destination: "/sell/store", permanent: false },
      { source: "/seller_request", destination: "/sell", permanent: false },
      { source: "/seller/individual", destination: "/sell/individual", permanent: false },
      { source: "/seller/individual_info", destination: "/sell/individual", permanent: false },
      // Delivery-partner sign-up is not offered; old links land on the seller page.
      { source: "/seller/delivery-company", destination: "/sell", permanent: false },
      { source: "/seller/driver", destination: "/sell", permanent: false },
      { source: "/seller/delivery-partner", destination: "/sell", permanent: false },
      { source: "/user-forgot-password", destination: "/forgot-password", permanent: false },
    ];
  },
  async rewrites() {
    const base = process.env.API_BASE_URL ?? "https://dev-backend.alabamarketplace.ng";
    return [{ source: "/bff/:path*", destination: `${base.replace(/\/$/, "")}/:path*` }];
  },
};

export default nextConfig;
