import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc, updateDoc, addDoc, collection, Timestamp } from 'firebase/firestore';
// Firestore security-rules tests. Run with `npm run test:rules` (needs Java 21+).
// The emulator host/port and project id come from `firebase emulators:exec`.
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080").split(":");
const projectId = process.env.GCLOUD_PROJECT || "demo-rules";
const env = await initializeTestEnvironment({ projectId,
  firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"), host, port: Number(port) } });
let pass = 0, fail = 0;
async function t(name, p, expectOk) {
  try { await (expectOk ? assertSucceeds(p()) : assertFails(p())); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', String(e.message).split('\n')[0]); }
}
await env.withSecurityRulesDisabled(async (ctx) => {
  const d = ctx.firestore();
  await setDoc(doc(d, 'users/seeker'), { role: 'user', uid: 'seeker', email: 's@x.com' });
  await setDoc(doc(d, 'users/seeker2'), { role: 'user', uid: 'seeker2' });
  await setDoc(doc(d, 'users/rec'), { role: 'recruiter', uid: 'rec' });
  await setDoc(doc(d, 'users/adm'), { role: 'admin', uid: 'adm' });
  await setDoc(doc(d, 'recruits/open'), { recruiterId: 'rec', status: 'active' });
  await setDoc(doc(d, 'recruits/paused'), { recruiterId: 'rec', status: 'paused' });
  await setDoc(doc(d, 'recruits/expired'), { recruiterId: 'rec', status: 'active', expiresAt: Timestamp.fromMillis(Date.now() - 86400000) });
  await setDoc(doc(d, 'payments/o1'), { userId: 'seeker', amount: 100 });
  await setDoc(doc(d, 'candidates/c1'), { name: 'C' });
});
const S = env.authenticatedContext('seeker', { email: 's@x.com' }).firestore();
const S2 = env.authenticatedContext('seeker2').firestore();
const R = env.authenticatedContext('rec').firestore();
const A = env.authenticatedContext('adm').firestore();
const N = env.unauthenticatedContext().firestore();
await t('anon cannot read jobs', () => getDoc(doc(N, 'recruits/open')), false);
await t('signed-in reads jobs', () => getDoc(doc(S, 'recruits/open')), true);
await t('seeker cannot self-promote to admin', () => updateDoc(doc(S, 'users/seeker'), { role: 'admin' }), false);
await t('seeker cannot set isPremium', () => updateDoc(doc(S, 'users/seeker'), { isPremium: true }), false);
await t('seeker cannot grant bonusCredits', () => updateDoc(doc(S, 'users/seeker'), { bonusCredits: 999 }), false);
await t('seeker can edit own profile', () => updateDoc(doc(S, 'users/seeker'), { headline: 'hi' }), true);
await t('seeker cannot read another seeker profile', () => getDoc(doc(S, 'users/seeker2')), false);
await t('seeker can read recruiter profile', () => getDoc(doc(S, 'users/rec')), true);
await t('signup cannot create admin', () => setDoc(doc(env.authenticatedContext('new1').firestore(), 'users/new1'), { role: 'admin' }), false);
await t('signup can create plain user', () => setDoc(doc(env.authenticatedContext('new2').firestore(), 'users/new2'), { role: 'user' }), true);
await t('seeker cannot post a job', () => setDoc(doc(S, 'recruits/x'), { recruiterId: 'seeker' }), false);
await t('recruiter can post own job', () => setDoc(doc(R, 'recruits/y'), { recruiterId: 'rec' }), true);
await t('recruiter cannot post as someone else', () => setDoc(doc(R, 'recruits/z'), { recruiterId: 'other' }), false);
await t('seeker applies to open job', () => setDoc(doc(S, 'job_applications/a1'), { user_id: 'seeker', post_id: 'open' }), true);
await t('seeker cannot apply to paused job', () => setDoc(doc(S, 'job_applications/a2'), { user_id: 'seeker', post_id: 'paused' }), false);
await t('seeker cannot apply to expired job', () => setDoc(doc(S, 'job_applications/a3'), { user_id: 'seeker', post_id: 'expired' }), false);
await t('seeker cannot apply as another user', () => setDoc(doc(S, 'job_applications/a4'), { user_id: 'seeker2', post_id: 'open' }), false);
await t('seeker2 cannot read seeker application', () => getDoc(doc(S2, 'job_applications/a1')), false);
await t('recruiter reads application', () => getDoc(doc(R, 'job_applications/a1')), true);
await t('client cannot write payments', () => setDoc(doc(S, 'payments/o2'), { userId: 'seeker' }), false);
await t('owner reads own payment', () => getDoc(doc(S, 'payments/o1')), true);
await t('other user cannot read payment', () => getDoc(doc(S2, 'payments/o1')), false);
await t('admin reads payment', () => getDoc(doc(A, 'payments/o1')), true);
await t('seeker cannot read candidates', () => getDoc(doc(S, 'candidates/c1')), false);
await t('recruiter reads candidates', () => getDoc(doc(R, 'candidates/c1')), true);
await t('seeker cannot write plans', () => setDoc(doc(S, 'subscription_plans/p'), { n: 1 }), false);
await t('admin writes plans', () => setDoc(doc(A, 'subscription_plans/p'), { n: 1 }), true);
await t('unknown collection denied', () => getDoc(doc(A, 'random/x')), false);
console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
