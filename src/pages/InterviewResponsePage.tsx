import type { DocumentData } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import popup from '@/components/ui/Popup';
import { callableMessage, getInterviewInvite, submitInterviewResponse, type InterviewInvite } from '@/lib/candidatePortal';
import { Building2, MapPin, UserRound } from 'lucide-react';

/**
 * Single candidate-facing step for an interview invite: the candidate confirms
 * availability *and* verifies their details on one page. (These used to be two
 * separate emails/pages — the verify-details mail is no longer sent.)
 */
export default function InterviewResponsePage() {
  const [searchParams] = useSearchParams();
  const candidateId = searchParams.get('candidateId');

  const [loading, setLoading] = useState(true);
  const [dates, setDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [interest, setInterest] = useState<'interested' | 'not_interested' | ''>('');
  const [existingResponse, setExistingResponse] = useState<DocumentData | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [invite, setInvite] = useState<InterviewInvite | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    dateOfJoining: '',
    currentSalary: '',
    expectedSalary: '',
    expectedSalaryPeriod: 'month',
    yearsExperience: '',
    experienceIn: '',
    readyToRelocate: 'no',
    laptop: 'no',
  });

  useEffect(() => {
    const fetchDetails = async () => {
      if (!candidateId) {
        setLoading(false);
        return;
      }
      try {
        // The invite is read through a Cloud Function: this page is opened
        // without signing in, and the interview data is not publicly readable.
        const loaded = await getInterviewInvite(candidateId);
        setInvite(loaded);
        setDates(loaded.dates);
        if (loaded.responded) {
          setExistingResponse(loaded);
          setSubmitted(true);
        }
      } catch (err) {
        console.error(err);
        popup.error(callableMessage(err, 'Failed to load details'));
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [candidateId]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!candidateId || saving) return;
    if (interest === 'interested' && (!selectedDate || !selectedTime)) {
      popup.error('Please select date & time');
      return;
    }
    setSaving(true);
    try {
      const accepted = interest === 'interested';
      await submitInterviewResponse({
        candidateId,
        accepted,
        slotDate: accepted ? selectedDate : undefined,
        slotTime: accepted ? selectedTime : undefined,
        details: accepted ? form : undefined,
      });

      popup.success('Response recorded. Thank you!');
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      popup.error(callableMessage(err, 'Failed to record response'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="p-6 text-center">Loading…</p>;
  if (!candidateId) return <p className="p-6 text-center text-destructive">Invalid link.</p>;

  const company = invite?.companyName?.trim() || '';
  const recruiter = invite?.recruiterName?.trim() || '';
  const role = invite?.role?.trim() || '';

  /* Who the invite is from: company mark + name, the role, and the recruiter. */
  const header = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border bg-ink/[0.03] px-5 py-4 sm:px-6">
      <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink text-lg font-black uppercase text-surface">
        {company ? company.charAt(0) : <Building2 className="h-6 w-6" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">Interview invitation</p>
        <h1 className="truncate text-xl font-black leading-tight text-ink sm:text-2xl">{company || 'Interview Confirmation'}</h1>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-ink/70">
          {role && <span className="font-semibold text-ink">{role}</span>}
          {invite?.roundType && <span>{invite.roundType} round</span>}
          {invite?.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{invite.location}</span>}
        </p>
      </div>
      {recruiter && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
          <UserRound className="h-4 w-4 shrink-0 text-ink/50" aria-hidden="true" />
          <div className="leading-tight">
            <p className="text-[11px] font-medium text-ink/50">Invited by</p>
            <p className="text-sm font-semibold text-ink">{recruiter}</p>
          </div>
        </div>
      )}
    </div>
  );

  if (existingResponse || submitted) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-muted p-4">
        <div className="bg-surface w-full max-w-xl overflow-hidden rounded-2xl border border-border shadow-xl">
          {header}
          <div className="space-y-2 p-8 text-center">
            <h2 className="text-2xl font-black text-ink">Thank you!</h2>
            <p className="text-ink/80">Your response has been recorded{company ? ` and shared with ${company}` : ''}.</p>
          </div>
        </div>
      </div>
    );
  }

  const isInterested = interest === 'interested';
  const field = 'w-full border border-border bg-surface rounded-xl px-3 py-2 text-sm text-ink placeholder:text-ink/40 focus:border-ink focus:ring-brand/20';

  return (
    <div className="h-dvh flex items-center justify-center bg-muted p-3 sm:p-4">
      {/* The card never grows past the screen: header and Submit stay put, the form scrolls inside. */}
      <div className="bg-surface flex max-h-full w-full max-w-[95vw] sm:max-w-xl flex-col overflow-hidden rounded-2xl border border-border shadow-xl">
        {header}

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 sm:p-8 thin-scrollbar">
          {/* Interest toggle */}
          <div className="flex justify-center gap-4">
            {([{ value: 'interested', label: 'Interested' }, { value: 'not_interested', label: 'Not Interested' }] as const).map(opt => (
              <button key={opt.value} type="button" onClick={() => setInterest(opt.value)} aria-pressed={interest === opt.value}
                className={`px-4 py-2 rounded-xl text-sm border transition-colors ${interest === opt.value ? 'border-ink/70 bg-ink/70 text-surface font-semibold hover:border-brand hover:bg-brand hover:text-ink' : 'border-border bg-surface text-ink font-semibold hover:border-ink'}`}>{opt.label}</button>
            ))}
          </div>

          {/* Date & time */}
          <div className={`${interest === 'not_interested' ? 'opacity-40 pointer-events-none' : ''}`}>
            <h2 className="text-lg font-semibold text-ink mb-2">Select a date &amp; time:</h2>
            <div className="space-y-4">
              {dates.map(d => (
                <div key={d} className="border border-border bg-surface rounded-xl p-3">
                  <label className="flex items-center gap-2 cursor-pointer font-medium">
                    <input type="radio" name="date" value={d} checked={selectedDate === d}
                      onChange={() => { setSelectedDate(d); setSelectedTime(''); }}
                      className="form-radio text-brand" disabled={!isInterested} />
                    {d}
                  </label>
                  {selectedDate === d && (
                    <div className="mt-2 ml-6 flex flex-wrap gap-4">
                      {["10:00 - 12:00 PM", "12:00 - 02:00 PM", "02:00 - 04:00 PM"].map(t => (
                        <label key={t} className="inline-flex items-center gap-2 text-sm cursor-pointer">
                          <input type="radio" name="time" value={t} checked={selectedTime === t} onChange={() => setSelectedTime(t)} className="form-radio text-brand" />
                          {t}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {dates.length === 0 && <p className="text-sm text-ink/60">No dates were offered with this invite.</p>}
            </div>
          </div>

          {/* Details — collected in the same step as the availability confirmation */}
          <div className={`${!isInterested ? 'opacity-40 pointer-events-none' : ''} border-t border-border pt-6`}>
            <h2 className="text-lg font-semibold text-ink mb-1">Verify your details</h2>
            <p className="text-sm text-ink/60 mb-4">This saves us a follow-up email before your first round.</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1" htmlFor="ir-doj">Date of Joining</label>
                <input id="ir-doj" type="date" name="dateOfJoining" value={form.dateOfJoining} onChange={handleFormChange} disabled={!isInterested} className={field} />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1" htmlFor="ir-current">Current Salary (₹)</label>
                <input id="ir-current" type="number" name="currentSalary" value={form.currentSalary} onChange={handleFormChange} disabled={!isInterested} className={field} />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1" htmlFor="ir-expected">Expected Salary (₹)</label>
                <div className="flex gap-2">
                  <input id="ir-expected" type="number" name="expectedSalary" value={form.expectedSalary} onChange={handleFormChange} disabled={!isInterested} className="min-w-0 flex-1 border border-border bg-surface rounded-xl px-3 py-2 text-sm text-ink placeholder:text-ink/40 focus:border-ink focus:ring-brand/20" />
                  <select name="expectedSalaryPeriod" aria-label="Expected salary period" value={form.expectedSalaryPeriod} onChange={handleFormChange} disabled={!isInterested} className="border border-border bg-surface rounded-xl px-2 py-2 text-sm text-ink focus:border-ink focus:ring-brand/20">
                    <option value="month">Per Month</option>
                    <option value="year">Per Year</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1" htmlFor="ir-years">Years of Experience</label>
                <input id="ir-years" type="number" name="yearsExperience" value={form.yearsExperience} onChange={handleFormChange} disabled={!isInterested} className={field} />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1" htmlFor="ir-exp-in">Experience In</label>
                <input id="ir-exp-in" type="text" name="experienceIn" value={form.experienceIn} onChange={handleFormChange} disabled={!isInterested} className={field} />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1" htmlFor="ir-relocate">Ready to Relocate</label>
                <select id="ir-relocate" name="readyToRelocate" value={form.readyToRelocate} onChange={handleFormChange} disabled={!isInterested} className={field}>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-ink/80 mb-1" htmlFor="ir-laptop">Do you have a Laptop?</label>
                <select id="ir-laptop" name="laptop" value={form.laptop} onChange={handleFormChange} disabled={!isInterested} className={field}>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-border px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full border border-ink/70 bg-ink/70 text-surface font-semibold px-4 py-2 rounded-xl hover:border-brand hover:bg-brand hover:text-ink disabled:opacity-50"
            disabled={saving || !interest || (isInterested && (!selectedDate || !selectedTime))}
          >
            {saving ? 'Submitting…' : 'Submit'}
          </button>
        </div>
      </div>
    </div>
  );
}
