export interface JsonLdProps {
  data: unknown;
}

/** Renders schema.org structured data as JSON-LD, escaping `<` to keep the script safe. */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
