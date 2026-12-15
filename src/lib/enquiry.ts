import { z } from 'zod';

/** Mirrors the checks inside the submit_enquiry() SQL function so users get instant feedback. The database re-validates. */
export const normalizePhone = (raw: string) => {
  const d = raw.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) return d.slice(2);
  if (d.length === 11 && d.startsWith('0')) return d.slice(1);
  return d;
};

export const enquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter the student’s full name').max(120),
  phone: z.string().trim().refine(v => /^[6-9]\d{9}$/.test(normalizePhone(v)), 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().max(200).optional().or(z.literal('')).refine(v => !v || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), 'Enter a valid email address'),
  programmeId: z.string().uuid().nullable().optional(),
  course: z.string().trim().max(160).optional().or(z.literal('')),
  qualification: z.string().trim().max(120).optional().or(z.literal('')),
  contact: z.enum(['phone', 'whatsapp', 'email']).default('phone'),
  request: z.enum(['information', 'callback', 'counselling', 'campus_visit']).default('information'),
  consent: z.literal(true, { errorMap: () => ({ message: 'Consent is required so the admissions team can contact you' }) }),
  source: z.string().max(200).optional(),
  website: z.string().max(0).optional(),          // honeypot: must stay empty
}).refine(v => v.programmeId || (v.course && v.course.length > 1), { message: 'Choose a preferred course', path: ['course'] })
  .refine(v => v.contact !== 'email' || !!v.email, { message: 'Add an email address to be contacted by email', path: ['email'] });

export type EnquiryInput = z.infer<typeof enquirySchema>;

/** Maps database exceptions from submit_enquiry() to HTTP responses without leaking internals. */
export function mapDbError(message: string): { status: number; error: string } {
  const known: Record<string, [number, string]> = {
    consent_required: [400, 'Consent is required.'], invalid_name: [400, 'Please check the name.'], invalid_phone: [400, 'Please check the mobile number.'],
    invalid_email: [400, 'Please check the email address.'], course_required: [400, 'Please choose a course.'], invalid_programme: [400, 'Please choose a course from the list.'],
    invalid_request: [400, 'Please choose what you need.'],
    rate_limited: [429, 'Too many enquiries from this connection. Please try again later or call the admissions office.'],
  };
  for (const [k, [status, error]] of Object.entries(known)) if (message.includes(k)) return { status, error };
  return { status: 500, error: 'We could not save your enquiry. Please try again.' };
}
