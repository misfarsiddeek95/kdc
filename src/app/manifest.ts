import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kalpitiya Diving Center',
    short_name: 'KDC',
    description: 'Family-run PADI 5 Star Dive Resort with dive centres in Kalpitiya and Trincomalee, Sri Lanka.',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#06003b',
    icons: [
      { src: '/images/kdc-icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/images/kdc-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
