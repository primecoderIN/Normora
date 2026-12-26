import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Server routing configuration specifying rendering modes.
 * Public marketing and legal pages render on the server for SEO and instant first paint,
 * while authenticated workspace views use client-side rendering.
 */
export const serverRoutes: ServerRoute[] = [
  {
    path: '',
    renderMode: RenderMode.Server
  },
  {
    path: 'how-it-works',
    renderMode: RenderMode.Server
  },
  {
    path: 'features',
    renderMode: RenderMode.Server
  },
  {
    path: 'faq',
    renderMode: RenderMode.Server
  },
  {
    path: 'contact',
    renderMode: RenderMode.Server
  },
  {
    path: 'privacy-policy',
    renderMode: RenderMode.Server
  },
  {
    path: 'terms-of-service',
    renderMode: RenderMode.Server
  },
  {
    path: '**',
    renderMode: RenderMode.Client
  }
];
