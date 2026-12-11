export const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function inline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}

function renderTable(lines) {
  if (lines.length < 2 || !lines.every(line => /^\|.*\|$/.test(line.trim()))) return '';
  const [head, divider, ...rows] = lines.map(line => line.trim().slice(1, -1).split('|').map(cell => cell.trim()));
  if (!divider.every(cell => /^-{3,}$/.test(cell))) return '';
  if (head.length < 2 || [divider, ...rows].some(row => row.length !== head.length)) return '';

  const heading = head.map(cell => `<th scope="col">${inline(cell)}</th>`).join('');
  const body = rows.map(row => `<tr>${row.map(cell => `<td>${inline(cell)}</td>`).join('')}</tr>`).join('');
  return `<div class="prose-table"><table><thead><tr>${heading}</tr></thead><tbody>${body}</tbody></table></div>`;
}

export function markdown(text) {
  return text.replace(/\r/g, '').trim().split(/\n{2,}/).map(block => {
    if (!block) return '';
    const lines = block.split('\n');
    const heading = block.match(/^(#{1,3})\s+(.+)$/);
    if (heading) return `<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;
    if (block.startsWith('```')) return `<pre><code>${escapeHtml(block.replace(/^```[^\n]*\n?|\n?```$/g, ''))}</code></pre>`;
    if (block.startsWith('> ')) return `<blockquote>${lines.map(line => inline(line.replace(/^>\s?/, ''))).join('<br>')}</blockquote>`;
    const listMarker = /^\d+\.\s+/.test(lines[0]) ? /^\d+\.\s+/ : /^[-*]\s+/;
    if (lines.every(line => listMarker.test(line))) {
      const tag = /^\d/.test(lines[0]) ? 'ol' : 'ul';
      return `<${tag}>${lines.map(line => `<li>${inline(line.replace(listMarker, ''))}</li>`).join('')}</${tag}>`;
    }
    return renderTable(lines) || `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('\n');
}
