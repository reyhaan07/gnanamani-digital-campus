import { describe, it, expect } from 'vitest';
import { enquirySchema, normalizePhone, mapDbError } from '@/lib/enquiry';

const base = { name: 'Arun Kumar', phone: '98765 43210', email: '', course: 'B.E. CSE', contact: 'phone', request: 'callback', consent: true } as const;

describe('enquiry validation', () => {
  it('normalises Indian numbers', () => {
    expect(normalizePhone('+91 98765-43210')).toBe('9876543210');
    expect(normalizePhone('09876543210')).toBe('9876543210');
  });
  it('accepts a minimal valid enquiry', () => { expect(enquirySchema.safeParse(base).success).toBe(true); });
  it('requires consent', () => { expect(enquirySchema.safeParse({ ...base, consent: false }).success).toBe(false); });
  it('rejects landline-style or short numbers', () => {
    expect(enquirySchema.safeParse({ ...base, phone: '0427 2345678' }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...base, phone: '12345' }).success).toBe(false);
  });
  it('requires a course', () => { expect(enquirySchema.safeParse({ ...base, course: '' }).success).toBe(false); });
  it('requires email when email is the preferred contact', () => {
    const r = enquirySchema.safeParse({ ...base, contact: 'email' });
    expect(r.success).toBe(false);
    expect(enquirySchema.safeParse({ ...base, contact: 'email', email: 'a@b.in' }).success).toBe(true);
  });
  it('rejects bots that fill the honeypot', () => { expect(enquirySchema.safeParse({ ...base, website: 'http://spam' }).success).toBe(false); });
  it('maps database errors without leaking internals', () => {
    expect(mapDbError('ERROR: rate_limited')).toEqual({ status: 429, error: expect.stringContaining('Too many') });
    expect(mapDbError('relation does not exist').status).toBe(500);
  });
});
