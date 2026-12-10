import { serializeJsonLd } from "@/lib/json-ld";

/**
 * The only place that writes a `<script type="application/ld+json">` body.
 * `serializeJsonLd` escapes `<`, `>`, `&`, U+2028 and U+2029, so no value can
 * close the script element; that is why the raw-HTML prop is safe here.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      // nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml -- body escaped by serializeJsonLd
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
