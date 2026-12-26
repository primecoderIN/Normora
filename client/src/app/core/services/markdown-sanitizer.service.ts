import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

const FORBIDDEN_MARKDOWN_TAGS = ['img', 'form', 'input', 'textarea', 'button', 'iframe', 'object', 'embed', 'svg', 'math'];

/**
 * Service responsible solely for parsing Markdown text and sanitizing it into safe HTML.
 * SSR-safe, blocks markdown image exfiltration and active embeds, and hardens external links.
 */
@Injectable({
  providedIn: 'root'
})
export class MarkdownSanitizerService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly cache = new Map<string, string>();
  private readonly maxCacheSize = 150;
  private static linkHookRegistered = false;

  constructor() {
    if (this.isBrowser && !MarkdownSanitizerService.linkHookRegistered) {
      DOMPurify.addHook('afterSanitizeAttributes', (node) => {
        if (node.tagName === 'A' && node.hasAttribute('href')) {
          const href = node.getAttribute('href') || '';
          if (/^https?:\/\//i.test(href)) {
            node.setAttribute('target', '_blank');
            node.setAttribute('rel', 'noopener noreferrer');
          }
        }
      });
      MarkdownSanitizerService.linkHookRegistered = true;
    }
  }

  /**
   * Parses markdown and sanitizes HTML. Uses an in-memory bounded cache for completed text.
   *
   * @param content The raw markdown string
   * @param cacheable Whether to cache the result (set false for rapid streaming chunks)
   */
  render(content: string, cacheable = true): string {
    if (!content) return '';

    if (cacheable) {
      const cached = this.cache.get(content);
      if (cached) return cached;
    }

    const parsed = marked.parse(content, { async: false, breaks: true }) as string;
    const sanitized = this.isBrowser
      ? DOMPurify.sanitize(parsed, {
          FORBID_TAGS: FORBIDDEN_MARKDOWN_TAGS,
        })
      : this.escapeHtmlForSsr(content);

    if (cacheable && content.length > 50) {
      this.cache.set(content, sanitized);
      if (this.cache.size > this.maxCacheSize) {
        const firstKey = this.cache.keys().next().value;
        if (firstKey) {
          this.cache.delete(firstKey);
        }
      }
    }

    return sanitized;
  }

  /** Clears the markdown parsing cache if necessary. */
  clearCache(): void {
    this.cache.clear();
  }

  private escapeHtmlForSsr(raw: string): string {
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/\n/g, '<br>');
  }
}
