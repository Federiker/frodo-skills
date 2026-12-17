/**
 * Markdown's HTML, with what may be wider than a phone made to scroll on its own and within the keyboard's reach: a
 * table in a focusable box (the table itself stays a table for a screen reader), a block of code focusable.
 */
export function scrollable(html: string): string {
  return html
    .replace(/<table(?=[\s>])/g, '<div class="scroll" tabindex="0"><table')
    .replaceAll("</table>", "</table></div>")
    .replace(/<pre(?![^>]*\stabindex=)(?=[\s>])/g, '<pre tabindex="0"');
}
