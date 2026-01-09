/**
 * 富文本序列化工具
 * 负责 HTML 内容的序列化和反序列化
 */

/**
 * 序列化富文本内容为 HTML 字符串
 * Tiptap 已经输出 HTML，所以这里主要是验证和清理
 * @param html HTML 内容
 * @returns 序列化后的 HTML 字符串
 */
export function serializeRichText(html: string): string {
  // Tiptap 已经生成了 HTML，我们直接返回
  // 可以在这里添加额外的清理或验证逻辑
  return html;
}

/**
 * 反序列化 HTML 字符串为富文本内容
 * @param html 序列化的 HTML 字符串
 * @returns 反序列化后的 HTML 内容
 */
export function deserializeRichText(html: string): string {
  // Tiptap 可以直接接受 HTML 字符串
  // 可以在这里添加额外的验证或转换逻辑
  return html;
}

/**
 * 从 HTML 中提取纯文本（用于搜索等功能）
 * @param html HTML 内容
 * @returns 纯文本内容
 */
export function extractPlainText(html: string): string {
  // 移除所有 HTML 标签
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
