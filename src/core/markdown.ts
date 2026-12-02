/**
 * A small, safe markdown renderer for the live preview (GitHub renders the
 * real thing). Everything is escaped first, so an imported profile cannot
 * inject markup. Supported: headings, paragraphs, bullet and numbered lists,
 * quotes, tables, rules, images, **bold**, *italic*, `code`, [links](https://…),
 * centred sections and palette-coloured text.
 */

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * GitHub has no text colour in markdown, but it renders LaTeX, and LaTeX has
 * \color. This is the form the editor's colour buttons write.
 */
export function colorText(text: string, hex: string): string {
  const safe = text.replace(/\\/g, '').replace(/([#$%&_{}])/g, '\\$1');
  return `$\\color{${hex}}{\\textsf{${safe}}}$`;
}

const COLOR = /\$\\color\{(#[0-9A-Fa-f]{6})\}\{\\textsf\{((?:\\[{}]|[^{}])*)\}\}\$/g;

export function inlineMd(src: string): string {
  return escapeHtml(src)
    .replace(COLOR, (_m, hex: string, text: string) => `<span style="color:${hex}">${text.replace(/\\(.)/g, '$1').replace(/\\amp;/g, '&amp;')}</span>`)
    .replace(/!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)/g, '<img src="$2" alt="$1" />')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'));

function block(para: string): string {
  const lines = para.split('\n');
  if (/^(-{3,}|\*{3,})$/.test(para.trim())) return '<hr />';
  const heading = para.match(/^(#{1,4})\s+(.*)$/);
  if (heading && lines.length === 1) return `<h${heading[1].length}>${inlineMd(heading[2])}</h${heading[1].length}>`;
  if (lines.length >= 2 && /^\s*\|?\s*:?-{3,}/.test(lines[1]) && lines[0].includes('|')) {
    const head = cells(lines[0]);
    const body = lines.slice(2).map(cells);
    return (
      '<table><thead><tr>' +
      head.map((c) => `<th>${inlineMd(c)}</th>`).join('') +
      '</tr></thead><tbody>' +
      body.map((row) => '<tr>' + head.map((_, i) => `<td>${inlineMd(row[i] ?? '')}</td>`).join('') + '</tr>').join('') +
      '</tbody></table>'
    );
  }
  if (lines.every((l) => /^\s*>\s?/.test(l))) return `<blockquote>${inlineMd(lines.map((l) => l.replace(/^\s*>\s?/, '')).join(' '))}</blockquote>`;
  if (lines.every((l) => /^\s*[-*]\s+/.test(l))) return '<ul>' + lines.map((l) => `<li>${inlineMd(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('') + '</ul>';
  if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) return '<ol>' + lines.map((l) => `<li>${inlineMd(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('') + '</ol>';
  return `<p>${inlineMd(lines.join(' '))}</p>`;
}

export function mdToHtml(src: string): string {
  const out: string[] = [];
  let buffer: string[] = [];
  let open = 0;
  const flush = () => {
    if (buffer.length) out.push(block(buffer.join('\n')));
    buffer = [];
  };
  for (const raw of src.trim().split('\n')) {
    const line = raw.trim();
    if (/^<(div|p) align="center">$/i.test(line)) {
      flush();
      out.push('<div style="text-align:center">');
      open++;
    } else if (/^<\/(div|p)>$/i.test(line) && open) {
      flush();
      out.push('</div>');
      open--;
    } else if (/^<br\s*\/?>$/i.test(line)) {
      flush();
      out.push('<br />');
    } else if (!line) {
      flush();
    } else {
      buffer.push(raw);
    }
  }
  flush();
  while (open-- > 0) out.push('</div>');
  return out.join('\n');
}
