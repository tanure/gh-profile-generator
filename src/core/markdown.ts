/**
 * A deliberately small markdown subset for text blocks: paragraphs, bullet
 * lists, **bold**, *italic*, `code` and [links](https://…). Everything is
 * escaped first, so imported profiles cannot inject markup into the preview.
 * GitHub renders the full markdown of text blocks; this only drives the preview
 * and the centred footer.
 */

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function inlineMd(src: string): string {
  return escapeHtml(src)
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
}

export function mdToHtml(src: string): string {
  return src
    .trim()
    .split(/\n{2,}/)
    .map((para) => {
      const lines = para.split('\n');
      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
        return '<ul>' + lines.map((l) => `<li>${inlineMd(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('') + '</ul>';
      }
      const heading = para.match(/^(#{1,4})\s+(.*)$/);
      if (heading) return `<h${heading[1].length}>${inlineMd(heading[2])}</h${heading[1].length}>`;
      return `<p>${inlineMd(lines.join(' '))}</p>`;
    })
    .join('\n');
}
