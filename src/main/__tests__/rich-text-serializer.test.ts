import {
  serializeRichText,
  deserializeRichText,
  extractPlainText,
  isValidHTML,
} from '../rich-text-serializer';

describe('Rich Text Serializer', () => {
  describe('serializeRichText', () => {
    it('should return HTML string as-is', () => {
      const html = '<p>Hello <strong>world</strong></p>';
      expect(serializeRichText(html)).toBe(html);
    });

    it('should handle empty string', () => {
      expect(serializeRichText('')).toBe('');
    });
  });

  describe('deserializeRichText', () => {
    it('should return HTML string as-is', () => {
      const html = '<p>Hello <strong>world</strong></p>';
      expect(deserializeRichText(html)).toBe(html);
    });

    it('should handle empty string', () => {
      expect(deserializeRichText('')).toBe('');
    });
  });

  describe('extractPlainText', () => {
    it('should remove HTML tags', () => {
      const html = '<p>Hello <strong>world</strong></p>';
      expect(extractPlainText(html)).toBe('Hello world');
    });

    it('should handle nested tags', () => {
      const html = '<div><p>Hello <em><strong>world</strong></em></p></div>';
      expect(extractPlainText(html)).toBe('Hello world');
    });

    it('should handle empty string', () => {
      expect(extractPlainText('')).toBe('');
    });

    it('should handle plain text without tags', () => {
      expect(extractPlainText('Hello world')).toBe('Hello world');
    });
  });

  describe('isValidHTML', () => {
    it('should return true for valid HTML string', () => {
      expect(isValidHTML('<p>Hello</p>')).toBe(true);
    });

    it('should return true for empty string', () => {
      expect(isValidHTML('')).toBe(true);
    });

    it('should return true for plain text', () => {
      expect(isValidHTML('Hello world')).toBe(true);
    });

    it('should return false for non-string values', () => {
      expect(isValidHTML(null as any)).toBe(false);
      expect(isValidHTML(undefined as any)).toBe(false);
      expect(isValidHTML(123 as any)).toBe(false);
    });
  });
});
