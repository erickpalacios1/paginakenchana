import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite abrir la tienda en modo desarrollo desde la red local (celular u otra PC).
  // Sin esto Next bloquea sus scripts y ningún botón (carrito, modo oscuro) funciona.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
