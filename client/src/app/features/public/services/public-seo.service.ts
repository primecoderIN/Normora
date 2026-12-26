import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface PublicSeoConfig {
  title: string;
  description: string;
  jsonLdId?: string;
  jsonLd?: Record<string, unknown>;
}

/**
 * Coordinates SSR-safe document titles, meta descriptions, OpenGraph tags,
 * and JSON-LD structured data across public marketing and legal routes.
 */
@Injectable({
  providedIn: 'root',
})
export class PublicSeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);

  apply(config: PublicSeoConfig, destroyRef?: DestroyRef): void {
    this.title.setTitle(config.title);
    this.meta.updateTag({ name: 'description', content: config.description });
    this.meta.updateTag({ property: 'og:title', content: config.title });
    this.meta.updateTag({ property: 'og:description', content: config.description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });

    if (config.jsonLd && config.jsonLdId) {
      const scriptId = `normora-jsonld-${config.jsonLdId}`;
      const existing = this.doc.getElementById(scriptId);
      if (existing) {
        existing.remove();
      }
      const script = this.doc.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(config.jsonLd).replace(/</g, '\\u003c');
      this.doc.head.appendChild(script);

      destroyRef?.onDestroy(() => {
        this.doc.getElementById(scriptId)?.remove();
      });
    }
  }
}
