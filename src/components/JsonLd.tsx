/** Renders pre-serialised JSON-LD (already escaped by serializeJsonLd). */
export function JsonLd({ json }: { json: string | null }) {
  if (!json) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
