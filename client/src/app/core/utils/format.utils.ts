import { TenantRoles } from '@core/constants/tenant-roles';

/**
 * Formats a byte count into a human-readable string (e.g., `1.4 MB`).
 * Guards against negative or non-finite inputs (e.g., over-quota remaining calculations).
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'] as const;
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Formats a usage ratio (`current / max`) as a clean percentage label.
 */
export function formatPercent(current: number, max: number): string {
  if (!Number.isFinite(max) || max <= 0 || !Number.isFinite(current) || current <= 0) {
    return '0%';
  }
  const ratio = (current / max) * 100;
  if (ratio < 0.01) return '< 0.01%';
  if (ratio < 1) return `${ratio.toFixed(2)}%`;
  return `${Math.round(ratio)}%`;
}

/**
 * Formats a vector retrieval relevance score (`0..1`) into a percentage string.
 */
export function formatRelevanceScore(score: number): string {
  if (!Number.isFinite(score) || score <= 0) return '0%';
  return `${Math.min(100, Math.round(score * 100))}%`;
}

/**
 * Extracts up to 2 uppercase initials from a person or organization name.
 */
export function getInitials(name: string | null | undefined, fallback = 'U'): string {
  const trimmed = name?.trim();
  if (!trimmed) return fallback;
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

/**
 * Neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR) for CSV export libraries
 * that apply RFC 4180 quoting themselves (e.g. FastDataTable `exportable`).
 */
export function sanitizeCsvValue(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

/**
 * Escapes a single CSV cell and neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`).
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = sanitizeCsvValue(value);
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Case-insensitive check for Workspace Administrator role across memberships and route guards.
 */
export function isAdminRole(role: string | null | undefined): boolean {
  return role?.trim().toLowerCase() === TenantRoles.Admin.toLowerCase();
}
