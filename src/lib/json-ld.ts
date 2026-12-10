/**
 * Serialize structured data for a `<script type="application/ld+json">` body.
 *
 * `JSON.stringify` leaves `<`, `>` and `&` as they are, so a value holding
 * `</script>` would end the script element and let the rest run as HTML.
 * Escaping them (and the U+2028/U+2029 line separators) as \uXXXX keeps the
 * JSON identical for parsers and inert for the HTML tokenizer.
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
