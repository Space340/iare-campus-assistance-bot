import { describe, it, expect } from 'vitest';
import { canonicalIareUrl, chunkText, evidenceExcerpt, isDocumentUrl, sourceKind } from '../lib/iare-index';

describe('Whole official website coverage', () => {
  it('preserves distinct Drupal pages instead of collapsing them into the homepage', () => {
    expect(canonicalIareUrl('http://iare.ac.in/?q=pages/building-area#table')).toBe('https://www.iare.ac.in/?q=pages/building-area');
    expect(canonicalIareUrl('https://www.iare.ac.in/?q=pages/campus-facilities')).not.toBe(canonicalIareUrl('https://www.iare.ac.in/?q=pages/building-area'));
  });
  it('keeps public PDFs but excludes other hosts and decorative assets', () => {
    expect(sourceKind('https://www.iare.ac.in/new.PDF')).toBe('pdf');
    expect(isDocumentUrl('https://www.iare.ac.in/new.PDF')).toBe(true);
    expect(isDocumentUrl('https://www.iare.ac.in/logo.png')).toBe(false);
    expect(canonicalIareUrl('https://samvidha.iare.ac.in/')).toBeNull();
  });
  it('indexes text beyond the old extraction cutoff', () => {
    const text = 'a'.repeat(12000) + 'Aerospace Hub 5478';
    expect(chunkText(text).join(' ')).toContain('Aerospace Hub 5478');
    expect(evidenceExcerpt(text, 'Aerospace Hub')).toContain('Aerospace Hub 5478');
  });
});