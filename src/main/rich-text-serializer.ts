/**
 * 富文本序列化工具
 * 负责 HTML 内容的序列化和反序列化
 */

const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 's', 'u', 'ul', 'ol', 'li', 'blockquote',
  'code', 'pre', 'a', 'hr', 'span'
]);

const GLOBAL_ALLOWED_ATTRIBUTES = new Set(['class']);
const TAG_ALLOWED_ATTRIBUTES: Record<string, Set<string>> = {
  a: new Set(['href', 'title', 'target', 'rel', 'class'])
};

/**
 * 判断链接是否安全。仅允许 http、https、mailto 和相对锚点。
 */
export function isSafeUrl(url: string): boolean {
  const trimmedUrl = url.trim();

  if (trimmedUrl.startsWith('#')) {
    return true;
  }

  try {
    const parsed = new URL(trimmedUrl);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function escapeHtml(html: string): string {
  return html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAllowedAttributes(tagName: string): Set<string> {
  return new Set([
    ...GLOBAL_ALLOWED_ATTRIBUTES,
    ...(TAG_ALLOWED_ATTRIBUTES[tagName] ?? [])
  ]);
}

/**
 * 清理富文本 HTML，移除危险标签、事件属性和不安全链接协议。
 * 该实现避免依赖 DOM 类型，方便主进程 TypeScript 构建和 Jest 环境运行。
 */
export function sanitizeRichText(html: string): string {
  if (typeof html !== 'string') {
    return '';
  }

  return html.replace(/<\/?([a-zA-Z][\w:-]*)([^>]*)>/g, (fullMatch, rawTagName: string, rawAttributes: string) => {
    const tagName = rawTagName.toLowerCase();

    if (!ALLOWED_TAGS.has(tagName)) {
      return '';
    }

    if (fullMatch.startsWith('</')) {
      return `</${tagName}>`;
    }

    const allowedAttributes = getAllowedAttributes(tagName);
    const attributes: string[] = [];
    const attributePattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
    let match: RegExpExecArray | null;

    while ((match = attributePattern.exec(rawAttributes)) !== null) {
      const attributeName = match[1].toLowerCase();
      const attributeValue = match[3] ?? match[4] ?? match[5] ?? '';

      if (attributeName.startsWith('on') || !allowedAttributes.has(attributeName)) {
        continue;
      }

      if (tagName === 'a' && attributeName === 'href' && !isSafeUrl(attributeValue)) {
        continue;
      }

      attributes.push(`${attributeName}="${escapeHtml(attributeValue)}"`);
    }

    if (tagName === 'a' && attributes.some(attribute => attribute.startsWith('href='))) {
      attributes.push('rel="noopener noreferrer"');
      attributes.push('target="_blank"');
    }

    const attributeText = attributes.length > 0 ? ` ${attributes.join(' ')}` : '';
    const selfClosing = /\/$/.test(rawAttributes.trim()) || tagName === 'br' || tagName === 'hr';
    return `<${tagName}${attributeText}${selfClosing ? ' /' : ''}>`;
  });
}

/**
 * 序列化富文本内容为 HTML 字符串
 * @param html HTML 内容
 * @returns 清理后的 HTML 字符串
 */
export function serializeRichText(html: string): string {
  return sanitizeRichText(html);
}

/**
 * 反序列化 HTML 字符串为富文本内容
 * @param html 序列化的 HTML 字符串
 * @returns 清理后的 HTML 内容
 */
export function deserializeRichText(html: string): string {
  return sanitizeRichText(html);
}

/**
 * 从 HTML 中提取纯文本（用于搜索等功能）
 * @param html HTML 内容
 * @returns 纯文本内容
 */
export function extractPlainText(html: string): string {
  if (typeof html !== 'string') {
    return '';
  }

  return html.replace(/<[^>]*>/g, '').trim();
}

/**
 * 验证 HTML 内容是否有效
 * @param html HTML 内容
 * @returns 是否有效
 */
export function isValidHTML(html: string): boolean {
  // 基本验证：检查是否为字符串且不为空
  if (typeof html !== 'string') {
    return false;
  }
  
  // 空字符串也是有效的（空笔记）
  return true;
}
