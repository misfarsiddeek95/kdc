import type { Metadata } from 'next';
import { registry } from '@/dc/gen/registry';
import { NOT_FOUND_META } from '@/lib/routes';

export const metadata: Metadata = {
  title: { absolute: NOT_FOUND_META.title },
  description: NOT_FOUND_META.description,
  robots: { index: false, follow: true },
};

const Nav = registry.Nav!.Component;
const Footer = registry.Footer!.Component;
const NotFoundPage = registry.NotFound!.Component;

export default function NotFound() {
  return (
    <>
      <Nav active="home" />
      <NotFoundPage />
      <Footer />
    </>
  );
}
