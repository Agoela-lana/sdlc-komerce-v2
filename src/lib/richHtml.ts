import { buildFileUrl } from '@/services/http';

const HTML_TAG_REGEX =
  /<\/?(?:p|h[1-6]|ul|ol|li|blockquote|strong|b|em|i|u|s|del|code|pre|a|br|hr|img|table|thead|tbody|tr|th|td|div|span)\b[^>]*>/i;

const ALLOWED_TAGS = new Set([
  'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 's', 'del',
  'code', 'pre', 'blockquote',
  'ul', 'ol', 'li',
  'a', 'img',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'div', 'span',
]);

const STRIP_ENTIRE_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'textarea', 'button', 'svg', 'math',
]);

export function hasHtmlMarkup(raw?: string | null): boolean {
  if (!raw) return false;
  return HTML_TAG_REGEX.test(raw);
}

function isSafeHref(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('//') || /[\r\n\t\\]/.test(trimmed)) return false;
  return /^(https?:\/\/|mailto:|\/(?!\/))/i.test(trimmed);
}

function normalizeImageSrc(src: string): string | null {
  const trimmed = src.trim();
  if (!trimmed || trimmed.includes('..') || /[\r\n\t\\]/.test(trimmed)) return null;
  if (/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/api/')) return trimmed;
  if (/^\/?(files|images)\//i.test(trimmed)) return buildFileUrl(trimmed);
  return null;
}

function sanitizeNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.textContent || '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null;

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (STRIP_ENTIRE_TAGS.has(tag)) return null;

  if (!ALLOWED_TAGS.has(tag)) {
    const frag = doc.createDocumentFragment();
    el.childNodes.forEach((child) => {
      const clean = sanitizeNode(child, doc);
      if (clean) frag.appendChild(clean);
    });
    return frag;
  }

  const out = doc.createElement(tag);

  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    if (isSafeHref(href)) {
      out.setAttribute('href', href.trim());
      out.setAttribute('target', '_blank');
      out.setAttribute('rel', 'noopener noreferrer');
    }
  } else if (tag === 'img') {
    const cleanSrc = normalizeImageSrc(el.getAttribute('src') || '');
    if (!cleanSrc) return null;
    out.setAttribute('src', cleanSrc);
    const alt = el.getAttribute('alt');
    if (alt) out.setAttribute('alt', alt);
    out.setAttribute('loading', 'lazy');
  } else if (tag === 'span') {
    const dataType = el.getAttribute('data-type');
    const cls = el.getAttribute('class') || '';
    if (dataType === 'mention' || /\bmention\b/i.test(cls)) {
      out.setAttribute('class', 'rich-mention');
    } else if (cls.includes('gherkin-badge')) {
      const safeGherkin = cls
        .split(/\s+/)
        .filter((c) => /^gherkin-badge(?:-[a-z]+)?$/.test(c))
        .join(' ');
      if (safeGherkin) out.setAttribute('class', safeGherkin);
    }
  } else if (tag === 'td' || tag === 'th') {
    const colspan = el.getAttribute('colspan');
    const rowspan = el.getAttribute('rowspan');
    if (colspan && /^\d+$/.test(colspan)) {
      const n = Math.min(20, Math.max(1, Number(colspan)));
      out.setAttribute('colspan', String(n));
    }
    if (rowspan && /^\d+$/.test(rowspan)) {
      const n = Math.min(20, Math.max(1, Number(rowspan)));
      out.setAttribute('rowspan', String(n));
    }
  }

  el.childNodes.forEach((child) => {
    const clean = sanitizeNode(child, doc);
    if (clean) out.appendChild(clean);
  });

  return out;
}

export function sanitizeRichHtml(raw: string): string {
  if (!raw) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
  const parser = new DOMParser();
  const parsed = parser.parseFromString(raw, 'text/html');
  const outDoc = document.implementation.createHTMLDocument('');
  const container = outDoc.createElement('div');

  parsed.body.childNodes.forEach((child) => {
    const clean = sanitizeNode(child, outDoc);
    if (clean) container.appendChild(clean);
  });

  return container.innerHTML;
}

export function estimateRichLineCount(raw: string): number {
  if (!raw) return 0;
  if (!hasHtmlMarkup(raw)) return raw.split('\n').length;
  const blockMatches = raw.match(/<\/(?:p|h[1-6]|li|blockquote|tr|pre|div)>|<br\s*\/?>/gi);
  const blockCount = blockMatches ? blockMatches.length : 1;
  const plain = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const wrappedEstimate = Math.ceil(plain.length / 85);
  return Math.max(blockCount, wrappedEstimate);
}

function nodeToEditableText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (STRIP_ENTIRE_TAGS.has(tag)) return '';

  const childrenText = Array.from(el.childNodes).map(nodeToEditableText).join('');

  switch (tag) {
    case 'br':
      return '\n';
    case 'hr':
      return '\n---\n';
    case 'h1':
      return `# ${childrenText.trim()}\n\n`;
    case 'h2':
      return `## ${childrenText.trim()}\n\n`;
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6':
      return `### ${childrenText.trim()}\n\n`;
    case 'p':
      return `${childrenText.trim()}\n\n`;
    case 'blockquote':
      return `${childrenText
        .trim()
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n')}\n\n`;
    case 'ul':
      return `${Array.from(el.children)
        .map((li) => `• ${nodeToEditableText(li).trim()}`)
        .join('\n')}\n\n`;
    case 'ol':
      return `${Array.from(el.children)
        .map((li, idx) => `${idx + 1}. ${nodeToEditableText(li).trim()}`)
        .join('\n')}\n\n`;
    case 'li':
      return childrenText.trim();
    case 'a': {
      const href = (el.getAttribute('href') || '').trim();
      const label = childrenText.trim();
      if (!href) return label;
      if (!label || label === href) return href;
      return `${label} (${href})`;
    }
    case 'code':
      return `\`${childrenText}\``;
    case 'pre':
      return `\`\`\`\n${childrenText.trim()}\n\`\`\`\n\n`;
    default:
      return childrenText;
  }
}

export function htmlToEditableText(raw: string): string {
  if (!raw || !hasHtmlMarkup(raw)) return raw;
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') return raw;
  const parsed = new DOMParser().parseFromString(raw, 'text/html');
  return Array.from(parsed.body.childNodes)
    .map(nodeToEditableText)
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function stripHtmlToText(raw?: string | null): string {
  if (!raw) return '';
  if (!hasHtmlMarkup(raw)) return raw;
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const parsed = new DOMParser().parseFromString(raw, 'text/html');
  return (parsed.body.textContent || '').replace(/\s+/g, ' ').trim();
}
