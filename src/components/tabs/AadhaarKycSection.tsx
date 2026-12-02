import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { BadgeCheck, Loader2, ShieldCheck, Upload, X } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { confirmAadhaarKyc, isAadhaarVerified, readQrFromImage, startAadhaarKyc } from '@/lib/aadhaarKyc';
import { errorMessage } from '@/lib/errors';
import popup from '@/components/ui/Popup';
import { useSkin, FOCUS } from '@/styles/skin';

/** Aadhaar status in a recruiter's profile; verifying happens in a centred window. */
export default function AadhaarKycSection() {
    const [verified, setVerified] = useState<{ last4: string } | null>(null);
    const [open, setOpen] = useState(false);

    // Live, so the badge follows verification and later profile edits.
    useEffect(() => {
        const uid = auth.currentUser?.uid;
        if (!uid) return;
        return onSnapshot(
            doc(db, 'users', uid),
            (snap) => {
                const data = snap.data();
                setVerified(isAadhaarVerified(data) ? { last4: data?.aadhaarKyc.aadhaarLast4 } : null);
            },
            (err) => console.error('Could not watch Aadhaar status:', err)
        );
    }, []);

    return (
        <div>
            <p className="text-xs font-bold text-ink">Aadhaar verification</p>
            {verified ? (
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />Verified · XXXX {verified.last4}
                </p>
            ) : (
                <button type="button" onClick={() => setOpen(true)} className={`mt-0.5 cursor-pointer text-sm font-medium text-ink underline underline-offset-2 ${FOCUS}`}>
                    Verify now
                </button>
            )}
            {open && !verified && <AadhaarKycModal onClose={() => setOpen(false)} />}
        </div>
    );
}

function AadhaarKycModal({ onClose }: { onClose: () => void }) {
    const skin = useSkin();
    const [consent, setConsent] = useState(false);
    /** Last four digits of the mobile, once the SMS is on its way. */
    const [sentTo, setSentTo] = useState('');
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);

    const close = () => { if (!busy) onClose(); };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [busy, onClose]);

    const handleImage = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setBusy(true);
        try {
            const { mobileLast4 } = await startAadhaarKyc(await readQrFromImage(file));
            setSentTo(mobileLast4);
            setCode('');
        } catch (err) {
            popup.error(errorMessage(err) || 'Could not check this QR code.');
        } finally {
            setBusy(false);
        }
    };

    const handleConfirm = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        try {
            await confirmAadhaarKyc(code);
            popup.success('Aadhaar verified');
            onClose();
        } catch (err) {
            popup.error(errorMessage(err) || 'Could not verify the code.');
            setBusy(false);
        }
    };

    return createPortal(
        <div
            // Above the profile panel (z-200); React events bubble through portals, so keep clicks from closing it.
            className="fixed inset-0 z-[250] flex items-center justify-center bg-black/40 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aadhaar-title"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
        >
            <div className={`w-full max-w-md border ${skin.edge} ${skin.surface} ${skin.radius} ${skin.shadow}`}>
                <div className={`flex items-center justify-between gap-3 border-b ${skin.edge} px-5 py-4`}>
                    <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${skin.iconTile}`} aria-hidden="true">
                            <ShieldCheck className="h-4 w-4" />
                        </span>
                        <h2 id="aadhaar-title" className={`${skin.heading} truncate`}>Verify your Aadhaar</h2>
                    </div>
                    <button type="button" onClick={close} disabled={busy} aria-label="Close" className={`flex h-9 w-9 cursor-pointer items-center justify-center ${skin.subtle} ${skin.subtleHover} ${skin.radius} ${FOCUS} disabled:opacity-40`}>
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>

                <div className="px-5 py-4">
                    {sentTo ? (
                        <form onSubmit={handleConfirm} className="space-y-3">
                            <label htmlFor="aadhaar-otp" className="block text-sm text-ink/80">
                                Enter the 6-digit code sent by SMS to the mobile ending <span className="font-semibold">{sentTo}</span>.
                            </label>
                            <input
                                id="aadhaar-otp"
                                autoFocus
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                value={code}
                                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                className={`w-full rounded-lg px-3 py-2 text-center text-lg tracking-[0.5em] ${skin.field} ${FOCUS}`}
                            />
                            <div className="flex items-center justify-end gap-3 pt-1">
                                <button type="button" onClick={() => setSentTo('')} disabled={busy} className={`cursor-pointer rounded-lg ${skin.secondary} ${FOCUS} disabled:opacity-50`}>
                                    Start again
                                </button>
                                <button type="submit" disabled={busy || code.length !== 6} className={`inline-flex cursor-pointer items-center gap-2 rounded-lg ${skin.cta} ${FOCUS} disabled:opacity-50`}>
                                    {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}Verify
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-3">
                            <p className="text-sm text-ink/80">
                                Upload a clear picture of the QR code on your e-Aadhaar. Your profile name and mobile number must match your Aadhaar.
                            </p>
                            <label className="flex cursor-pointer items-start gap-2 text-xs text-ink/70">
                                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="form-checkbox mt-0.5 h-4 w-4 text-brand" />
                                <span>I consent to my Aadhaar QR details being checked to verify my identity. The picture is not uploaded; only the verification result and the last 4 digits are kept, with a coded fingerprint to stop reuse.</span>
                            </label>
                            <div className="flex items-center justify-end gap-3 pt-1">
                                <button type="button" onClick={close} disabled={busy} className={`cursor-pointer rounded-lg ${skin.secondary} ${FOCUS} disabled:opacity-50`}>
                                    Cancel
                                </button>
                                <label className={`inline-flex items-center gap-2 rounded-lg ${skin.cta} ${consent && !busy ? 'cursor-pointer' : 'pointer-events-none opacity-50'}`}>
                                    {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
                                    {busy ? 'Checking…' : 'Upload QR'}
                                    <input type="file" accept="image/png,image/jpeg" disabled={!consent || busy} onChange={handleImage} className="sr-only" />
                                </label>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}
