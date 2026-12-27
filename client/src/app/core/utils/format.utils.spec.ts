import { describe, expect, it } from 'vitest';
import {
  escapeCsvCell,
  formatBytes,
  formatPercent,
  formatRelevanceScore,
  getInitials,
  isAdminRole,
  sanitizeCsvValue,
} from './format.utils';

describe('format.utils', () => {
  it('clamps negative, zero, and non-finite byte values safely', () => {
    expect(formatBytes(-512)).toBe('0 B');
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(Number.NaN)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1.5 * 1024 * 1024)).toBe('1.5 MB');
  });

  it('formats usage percentages cleanly including sub-1% values', () => {
    expect(formatPercent(0, 100)).toBe('0%');
    expect(formatPercent(5, 0)).toBe('0%');
    expect(formatPercent(1, 50000)).toBe('< 0.01%');
    expect(formatPercent(1, 200)).toBe('0.50%');
    expect(formatPercent(45, 100)).toBe('45%');
  });

  it('formats and bounds relevance scores', () => {
    expect(formatRelevanceScore(-0.1)).toBe('0%');
    expect(formatRelevanceScore(0.876)).toBe('88%');
    expect(formatRelevanceScore(1.5)).toBe('100%');
  });

  it('extracts initials cleanly with fallback', () => {
    expect(getInitials('Sanjeev Kumar')).toBe('SK');
    expect(getInitials('Normora')).toBe('NO');
    expect(getInitials('   ', 'AD')).toBe('AD');
  });

  it('neutralizes CSV spreadsheet formula injection payloads', () => {
    expect(sanitizeCsvValue('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(sanitizeCsvValue('Safe Text')).toBe('Safe Text');
    expect(escapeCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
    expect(escapeCsvCell('+SUM(A1:A5)')).toBe(`"'+SUM(A1:A5)"`);
    expect(escapeCsvCell('-1+2')).toBe(`"'-1+2"`);
    expect(escapeCsvCell('@evil')).toBe(`"'@evil"`);
    expect(escapeCsvCell('Alice, "Admin"')).toBe(`"Alice, ""Admin"""`);
  });

  it('matches workspace administrator role case-insensitively', () => {
    expect(isAdminRole('admin')).toBe(true);
    expect(isAdminRole('Admin')).toBe(true);
    expect(isAdminRole(' ADMIN ')).toBe(true);
    expect(isAdminRole('employee')).toBe(false);
    expect(isAdminRole(undefined)).toBe(false);
  });
});
