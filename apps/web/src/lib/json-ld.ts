// Safe serialisation of JSON-LD structured data.
//
// The payload is injected with dangerouslySetInnerHTML, so a value containing
// `</script>` (a product name, a customer review title…) would close the tag
// and let attacker-supplied markup run as script. Escaping `<`, `>` and the
// U+2028/U+2029 line separators keeps the JSON valid while making that
// impossible.
export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
