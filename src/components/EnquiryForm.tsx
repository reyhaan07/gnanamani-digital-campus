'use client';
import { useState } from 'react';

type Option = { id: string | null; label: string; level: string };
type Errors = Record<string, string>;

export default function EnquiryForm({ options, initialCourse = '' }: { options: Option[]; initialCourse?: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState('');
  const [ref, setRef] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const choice = String(fd.get('course') ?? '');
    const opt = options.find(o => (o.id ?? o.label) === choice);
    const payload = {
      name: fd.get('name'), phone: fd.get('phone'), email: fd.get('email'), qualification: fd.get('qualification'),
      programmeId: opt?.id ?? null, course: opt ? opt.label : choice, contact: fd.get('contact'), request: fd.get('request'),
      consent: fd.get('consent') === 'on', website: fd.get('website'),
      source: typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('utm_campaign') ?? document.referrer.slice(0, 200) : undefined,
    };
    setState('sending'); setErrors({}); setMessage('');
    try {
      const res = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { setErrors(json.fields ?? {}); setMessage(json.error ?? 'Something went wrong.'); setState('error'); return; }
      setRef(json.reference); setState('done');
    } catch { setMessage('Network error. Please check your connection and try again.'); setState('error'); }
  }

  if (state === 'done') return (
    <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
      <p className="text-lg font-bold text-emerald-900">Thank you. Your enquiry has been received.</p>
      <p className="mt-2 text-sm text-emerald-800">Reference <span className="font-mono font-semibold">{ref}</span>. An admissions counsellor will contact you by your preferred method.</p>
    </div>);

  const field = 'mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm focus:border-navy-700';
  const Err = ({ k }: { k: string }) => errors[k] ? <p id={`${k}-err`} className="mt-1 text-xs text-red-700">{errors[k]}</p> : null;
  const aria = (k: string) => ({ 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `${k}-err` : undefined });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 rounded-2xl bg-white p-6 shadow-sm sm:grid-cols-2" aria-busy={state === 'sending'}>
      <label className="text-sm font-medium">Student name *<input name="name" required autoComplete="name" className={field} {...aria('name')} /><Err k="name" /></label>
      <label className="text-sm font-medium">Mobile number *<input name="phone" required inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" className={field} {...aria('phone')} /><Err k="phone" /></label>
      <label className="text-sm font-medium">Email<input name="email" type="email" autoComplete="email" className={field} {...aria('email')} /><Err k="email" /></label>
      <label className="text-sm font-medium">Current qualification<select name="qualification" className={field} defaultValue="">
        <option value="">Select</option><option>Class XII (appearing)</option><option>Class XII (completed)</option><option>Diploma</option><option>Undergraduate degree</option><option>Other</option></select></label>
      <label className="text-sm font-medium sm:col-span-2">Preferred course *<select name="course" required className={field} defaultValue={options.find(o => o.label === initialCourse) ? (options.find(o => o.label === initialCourse)!.id ?? initialCourse) : ''} {...aria('course')}>
        <option value="" disabled>Select a programme</option>
        {['UG', 'PG'].map(l => <optgroup key={l} label={l === 'UG' ? 'Undergraduate' : 'Postgraduate'}>{options.filter(o => o.level === l).map(o => <option key={o.label} value={o.id ?? o.label}>{o.label}</option>)}</optgroup>)}
        <option value="Not sure yet">Not sure yet – need guidance</option></select><Err k="course" /></label>
      <label className="text-sm font-medium">I would like<select name="request" className={field} defaultValue="callback">
        <option value="callback">A call back</option><option value="counselling">A counselling session</option><option value="campus_visit">To book a campus visit</option><option value="information">Information only</option></select></label>
      <fieldset className="text-sm font-medium"><legend>Preferred contact *</legend>
        <div className="mt-2 flex gap-4">{[['phone', 'Phone'], ['whatsapp', 'WhatsApp'], ['email', 'Email']].map(([v, l]) => <label key={v} className="flex items-center gap-2 font-normal"><input type="radio" name="contact" value={v} defaultChecked={v === 'phone'} />{l}</label>)}</div></fieldset>
      <div className="hidden" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-3 text-sm sm:col-span-2"><input type="checkbox" name="consent" className="mt-1 h-4 w-4" {...aria('consent')} />
        <span>I agree that Gnanamani College of Technology may contact me about admissions using the details above. My details are used only for this purpose and are not shared publicly.</span></label>
      <Err k="consent" />
      {message && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{message}</p>}
      <button type="submit" disabled={state === 'sending'} className="rounded-full bg-navy-900 px-6 py-3 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60 sm:col-span-2 sm:w-fit">
        {state === 'sending' ? 'Sending…' : 'Submit enquiry'}</button>
    </form>
  );
}
