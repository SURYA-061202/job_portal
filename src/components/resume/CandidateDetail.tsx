'use client';
import { errorMessage } from '@/lib/errors';

import type { Candidate, RecruitmentRequest } from '@/types';
import { ArrowLeft, MailPlus, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { deleteDoc, doc, getDoc, type DocumentData } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { getUserApplications } from '@/lib/jobApplications';
import InterviewInviteModal from './InterviewInviteModal';
import ResumePreviewModal from './ResumePreviewModal';
import { CREDIT_COST, spendCredits, unlockKey } from '@/lib/credits';
import { ref, deleteObject } from 'firebase/storage';
import { usePopup } from '@/components/ui/Popup';
import { useSkin, FOCUS } from '@/styles/skin';

interface CandidateDetailProps {
  candidate: Candidate;
  onBack: () => void;
  onInviteSent?: () => void;
  onRemoveCandidate?: () => void;
  onUpdateCandidate?: (updatedCandidate: Candidate) => void;
  /** Applications the parent loaded for this candidate; null while they are loading. */
  userApplications?: DocumentData[] | null;
  /** Post ID this candidate list is currently filtered to (set only when reached via the Posts module). Gates the "Send Interview Invite" action. */
  activePostId?: string | null;
}

export default function CandidateDetail({ candidate: initialCandidate, onBack, onInviteSent, onRemoveCandidate, userApplications, activePostId }: CandidateDetailProps) {
  const [candidate, setCandidate] = useState(initialCandidate);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showResumePreview, setShowResumePreview] = useState(false);
  const [marksheetUrl, setMarksheetUrl] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  const [jobPosts, setJobPosts] = useState<RecruitmentRequest[]>([]);
  const [appliedPosts, setAppliedPosts] = useState<DocumentData[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const { showSuccess, showError } = usePopup();
  const skin = useSkin();

  // Set only when this detail view was reached through the Posts module, so the
  // header can name the post the candidate is being reviewed for.
  const activePost = activePostId ? jobPosts.find(p => p.id === activePostId) : null;

  // Reached via Posts > Recruitment Detail > Candidates: the post context is
  // already known, so the applied-posts list (and the module-only actions)
  // belong to the Candidates-module path only.
  const isPostContext = !!activePostId;

  // Only the post this candidate is being reviewed for is needed (its title and
  // department in the header) - one document, not the whole recruits collection.
  useEffect(() => {
    if (!activePostId) { setJobPosts([]); return; }
    let cancelled = false;
    getDoc(doc(db, 'recruits', activePostId))
      .then((snap) => {
        if (!cancelled && snap.exists()) setJobPosts([{ id: snap.id, ...snap.data() } as RecruitmentRequest]);
      })
      .catch((error) => console.error('Error fetching post:', error));
    return () => { cancelled = true; };
  }, [activePostId]);

  // Interview status/round info (written by the invite modal and the Shortlisted module)
  const [interviewInfo, setInterviewInfo] = useState<{ roundType?: string; status?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchInterviewInfo = async () => {
      if (!candidate.id) return;
      try {
        const snap = await getDoc(doc(db, 'interviews', candidate.id));
        if (!cancelled) {
          setInterviewInfo(snap.exists() ? (snap.data() as { roundType?: string; status?: string }) : null);
        }
      } catch (error) {
        console.error('Error fetching interview info:', error);
      }
    };
    fetchInterviewInfo();
    return () => { cancelled = true; };
  }, [candidate.id]);

  // Fetch applied posts for this candidate (Candidates-module path only)
  useEffect(() => {
    const fetchAppliedPosts = async () => {
      if (!candidate.id) return;

      if (isPostContext) {
        setAppliedPosts([]);
        setLoadingPosts(false);
        return;
      }

      // The parent is still loading this candidate's applications: wait for them.
      if (userApplications === null) {
        setAppliedPosts([]);
        setLoadingPosts(true);
        return;
      }

      // The parent already loaded the applications (with their posts): use them as they are.
      if (userApplications) {
        setLoadingPosts(false);
        const postsWithDetails = await Promise.all(
          userApplications.map(async (app: DocumentData) => {
            if (app.postDetails !== undefined) return app;
            try {
              const postDoc = await getDoc(doc(db, 'recruits', app.post_id));
              if (postDoc.exists()) {
                return { ...app, postDetails: { id: postDoc.id, ...postDoc.data() } };
              }
              return app;
            } catch {
              return app;
            }
          })
        );
        setAppliedPosts(postsWithDetails);
        return;
      }

      setLoadingPosts(true);
      try {
        // Only this candidate's applications (single-field filter, no composite index needed).
        const applications: DocumentData[] = await getUserApplications(candidate.id);
        
        const postsWithDetails = await Promise.all(
          applications.map(async (app: DocumentData) => {
            try {
              const postDoc = await getDoc(doc(db, 'recruits', app.post_id));
              if (postDoc.exists()) {
                return { ...app, postDetails: { id: postDoc.id, ...postDoc.data() } };
              }
              return app;
            } catch {
              return app;
            }
          })
        );
        
        setAppliedPosts(postsWithDetails);
      } catch (error: unknown) {
        console.error('Error fetching applied posts:', errorMessage(error) || error);
        setAppliedPosts([]);
      } finally {
        setLoadingPosts(false);
      }
    };
    fetchAppliedPosts();
  }, [candidate.id, userApplications, isPostContext]);

  // If initialCandidate changes, update local state
  if (initialCandidate.id !== candidate.id) {
    setCandidate(initialCandidate);
  }

  const handleRemove = async () => {
    setRemoving(true);
    try {
      // Defensive check
      if (!candidate.id) throw new Error('Candidate ID is missing.');
      // Delete from Firestore
      await deleteDoc(doc(db, 'candidates', candidate.id));
      // Delete from Firebase Storage
      if (candidate.resumeUrl) {
        const match = candidate.resumeUrl.match(/resumes\/([^/?#]+)/);
        const fileName = match ? match[1] : null;
        if (fileName) {
          const fileRef = ref(storage, `resumes/${fileName}`);
          await deleteObject(fileRef).catch(() => {});
        }
      }
      showSuccess('Candidate removed successfully');
      onRemoveCandidate?.();
    } catch {
      showError('Failed to remove candidate');
      setRemoving(false);
    }
  };

  // Status to show in place of the invite action once the candidate has moved
  // beyond "applied" (shortlisted, or in an interview round).
  const statusLabel = (() => {
    const statuses = [candidate.status, interviewInfo?.status].filter(Boolean) as string[];
    const round = statuses.find((s) => /^round\d+$/.test(s));
    if (round) {
      const roundNumber = round.replace(/\D/g, '');
      const roundName = interviewInfo?.roundType || candidate.interviewDetails?.roundType || '';
      return roundName ? `Round ${roundNumber} - ${roundName}` : `Round ${roundNumber}`;
    }
    const status = statuses.find((s) => ['shortlisted', 'selected', 'rejected'].includes(s));
    if (status) return status.charAt(0).toUpperCase() + status.slice(1);
    return null;
  })();

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Masthead - the Posts/Candidates recipe: hairline edge, surface, radius,
          elevation and brand wash from the active skin. Title row carries the
          back control, the candidate name with the post title beside it, and
          the interview status pinned to the right end; a description sits under
          the title. */}
      <div className={`shrink-0 mb-4 overflow-hidden border ${skin.edge} ${skin.surface} ${skin.radius} ${skin.headerWash}`}>
        <div className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
          {/* Left: Back + Name/Post */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={onBack}
              className={`group inline-flex h-8 w-8 shrink-0 items-center justify-center ${skin.iconTile} rounded-lg cursor-pointer transition-colors duration-200 hover:border-ink/40 hover:text-ink ${FOCUS}`}
              title="Back"
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h1 className={`${skin.heading} max-w-full truncate`}>
                  {candidate.name}
                </h1>
                {activePost?.jobTitle && (
                  <>
                    <span aria-hidden="true" className={skin.subtle}>·</span>
                    <span className={`${skin.heading} max-w-full truncate`}>
                      {activePost.jobTitle}
                    </span>
                  </>
                )}
              </div>
              {/* Description - starts at the title's left edge. */}
              <p className={`mt-1.5 ${skin.body}`}>
                Review the candidate's contact details, skills, education and experience.
              </p>
              {candidate.selectedInterviewDate && (
                <p className={`${skin.meta} mt-1`}>Interview on {candidate.selectedInterviewDate}</p>
              )}
            </div>
          </div>

          {/* Right end: interview status, or the invite action while the
              candidate is still awaiting an invite. */}
          {activePostId && (
            <div className="flex shrink-0 items-center gap-2">
              {statusLabel ? (
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink`}
                  title="Interview status"
                >
                  {statusLabel}
                </span>
              ) : candidate.email ? (
                <button
                  onClick={() => setShowInviteModal(true)}
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center ${skin.iconTile} rounded-lg cursor-pointer transition-colors duration-200 hover:border-ink/40 hover:text-ink active:scale-95 ${FOCUS}`}
                  title="Send Interview Invite"
                  aria-label="Send interview invite"
                >
                  <MailPlus className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Controls row below the header: when reached via the Posts module the
          left field is the post's department; the Candidates path shows no
          context field. Delete and Resume sit at the right end. */}
      <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
        {activePostId && activePost?.department && (
          <span className="inline-flex max-w-full items-center gap-1.5">
            <span className="shrink-0 text-xs font-medium text-ink/60">Department</span>
            <span className="max-w-full truncate rounded-lg border border-ink bg-surface px-2.5 py-1 text-sm font-bold text-ink">{activePost.department}</span>
          </span>
        )}

        <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
          <button
            onClick={handleRemove}
            disabled={removing}
            className={`inline-flex items-center gap-1.5 cursor-pointer rounded-lg border border-destructive bg-surface px-4 py-2 text-xs font-semibold uppercase tracking-wider text-destructive transition-colors duration-200 hover:bg-destructive hover:text-white disabled:opacity-50 ${FOCUS}`}
          >
            {removing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {removing ? 'Deleting...' : 'Delete'}
          </button>

          <button
            type="button"
            onClick={async () => {
              if (!candidate.resumeUrl) return;
              // Opening a resume costs credit points (once per candidate).
              const { ok } = await spendCredits('view', { kind: 'view_resume', note: candidate.name, unlockKey: unlockKey(candidate.id, 'resume'), label: 'Viewing a resume' });
              if (ok) setShowResumePreview(true);
            }}
            className={`inline-flex items-center gap-1.5 cursor-pointer rounded-lg ${skin.cta} ${FOCUS}`}
          >
            Resume
          </button>
        </div>
      </div>

      {/* Content - the white results panel fills the height that remains
          below the header; every section inside it is a grey card, the same
          recipe as the Recruitment Detail page. The panel's top and bottom
          padding are pinned strips on the panel itself, so they stay at the
          top and bottom of the body bg while the sections scroll between
          them. */}
      <div className="flex-1 min-h-0 flex flex-col pb-4">
        <div className={`flex-1 min-h-0 flex flex-col overflow-hidden border ${skin.edge} ${skin.radius} ${skin.resultsPanel}`}>
            <div className="h-4 sm:h-6 shrink-0" aria-hidden="true" />
            <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="px-4 sm:px-6 space-y-4">
            {/* Applied Posts - Candidates-module path only; when the detail is
                reached through a post the context is already known. */}
            {!isPostContext && (
            <div className={`border ${skin.edge} ${skin.cardSurface} ${skin.radius} px-4 py-4 sm:px-6 sm:py-5`}>
              <h3 className={`${skin.cardTitle} mb-4`}>
                Applied Posts
              </h3>
              {loadingPosts ? (
                <div className="flex items-center gap-2 text-ink/60">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading applied posts...</span>
                </div>
              ) : appliedPosts.length === 0 ? (
                <p className="text-ink/60 text-sm">No applications found</p>
              ) : (
                <div className="space-y-3">
                  {appliedPosts.map((app, index) => (
                    <div key={index}>
                      {app.postDetails ? (
                        <div>
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-semibold text-ink flex items-center gap-2">
                                {app.postDetails.jobTitle || 'Job Post'}
                                {candidate.rankings && candidate.rankings[app.post_id] && (
                                  <span className={`text-xs px-2 py-0.5 rounded border ${candidate.rankings[app.post_id].score >= 70 ? 'bg-ink/10 text-ink border-ink/20' :
                                    candidate.rankings[app.post_id].score >= 40 ? 'bg-brand/10 text-brand border-brand/20' :
                                      'bg-destructive/10 text-destructive border-destructive/20'
                                    }`}>
                                    {candidate.rankings[app.post_id].score}% Match
                                  </span>
                                )}
                              </h4>
                              <p className="text-sm text-ink/70 mt-1">{app.postDetails.department || 'Department not specified'}</p>
                              <p className={`mt-1 ${skin.meta}`}>
                                Applied: {app.created_at?.toDate?.() ? new Date(app.created_at.toDate()).toLocaleDateString() : (app.created_at ? new Date(app.created_at).toLocaleDateString() : 'N/A')}
                              </p>
                            </div>
                            <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${app.status === 'shortlisted' ? 'bg-brand/10 text-brand border-brand/20' :
                              app.status === 'selected' ? 'bg-ink/10 text-ink border-ink/20' :
                                app.status === 'offer_accepted' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                                  app.status === 'offer_declined' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                                    app.status === 'offer_sent' || app.status === 'offer' ? 'bg-brand/10 text-brand border-brand/20' :
                                      app.status === 'rejected' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                                        app.status === 'interviewed' ? 'bg-muted text-ink/70 border-border' :
                                          'border-border bg-surface text-ink/70'
                              }`}>
                              {app.status === 'shortlisted' ? 'Shortlisted' :
                               app.status === 'selected' ? 'Selected' :
                               app.status === 'offer_accepted' ? 'Offer Accepted' :
                               app.status === 'offer_declined' ? 'Offer Declined' :
                               app.status === 'offer_sent' || app.status === 'offer' ? 'Offer Sent' :
                               app.status === 'rejected' ? 'Rejected' :
                               app.status === 'interviewed' ? 'Interviewed' :
                               app.status === 'applied' ? 'Applied' :
                               app.status || 'Pending'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-ink/60 text-sm">Post details not available</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}

            {/* Contact Info */}
            <div className={`border ${skin.edge} ${skin.cardSurface} ${skin.radius} px-4 py-4 sm:px-6 sm:py-5`}>
              <h3 className={`${skin.cardTitle} mb-3`}>
                Contact Information
              </h3>
              <div className="space-y-3">
                {candidate.email && (
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-ink/60 font-medium w-16">Email:</span>
                    <span className="text-ink/80">{candidate.email}</span>
                  </div>
                )}
                {candidate.phone && (
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-ink/60 font-medium w-16">Phone:</span>
                    <span className="text-ink/80">{candidate.phone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Skills - grey tags, the same recipe as the Recruitment Detail
                page's Required Skills section. */}
            {candidate.skills && candidate.skills.length > 0 && (
              <div className={`border ${skin.edge} ${skin.cardSurface} ${skin.radius} px-4 py-4 sm:px-6 sm:py-5`}>
                <h3 className={`${skin.cardTitle} mb-3`}>
                  Skills
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {candidate.skills.map((skill, index) => (
                    <span key={index} className="rounded-lg bg-border px-2 py-1 text-xs font-medium text-ink/70">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {candidate.education && candidate.education.length > 0 && (
              <div className={`border ${skin.edge} ${skin.cardSurface} ${skin.radius} px-4 py-4 sm:px-6 sm:py-5`}>
                <h3 className={`${skin.cardTitle} mb-4`}>
                  Education
                </h3>
                <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-6">
                  {candidate.education.map((edu, index) => (
                    <div key={index} className="min-w-0 grow basis-60">
                      {(edu.degree || edu.field) && (
                        <p className="text-ink/80 font-medium">
                          {edu.degree}
                          {edu.field && ` in ${edu.field}`}
                        </p>
                      )}
                      <p className="text-ink/70">{edu.institution}</p>
                      {edu.cgpa && (
                        <p className="mt-1 text-sm text-ink/60">
                          {isNaN(parseFloat(String(edu.cgpa))) ? edu.cgpa : `CGPA: ${edu.cgpa}`}
                        </p>
                      )}
                      {edu.year && <p className="mt-2 text-sm text-ink/60">{edu.duration ? `Duration: ${edu.year}` : edu.year}</p>}
                      {edu.arrears && <p className="mt-1 text-sm text-ink/60">History of Arrears: {edu.arrears}</p>}
                      {edu.educationGap && <p className="mt-1 text-sm text-ink/60">Gap in Education: {edu.educationGap}</p>}
                      {edu.marksheetUrl && (
                        <p className="mt-1 text-sm text-ink/60">
                          <button type="button" onClick={() => setMarksheetUrl(edu.marksheetUrl ?? null)} className="cursor-pointer text-left underline underline-offset-2 hover:text-ink">
                            {edu.marksheetName || 'Marksheet.pdf'}
                          </button>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Experience */}
            <div className={`border ${skin.edge} ${skin.cardSurface} ${skin.radius} px-4 py-4 sm:px-6 sm:py-5`}>
              <h3 className={`${skin.cardTitle} mb-3`}>
                Experience
              </h3>
              {(candidate.role || candidate.experience) && (
                <div className={`space-y-1.5${candidate.extractedData?.workExperience?.length ? ` mb-4 pb-4 border-b ${skin.edge}` : ''}`}>
                  {candidate.role && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-ink/60">Role:</span>
                      <span className="text-sm font-semibold text-ink">{candidate.role}</span>
                    </div>
                  )}
                  {candidate.experience && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-ink/60">Overall:</span>
                      <span className="text-sm font-semibold text-ink">{candidate.experience}</span>
                    </div>
                  )}
                </div>
              )}
              {candidate.extractedData?.workExperience && candidate.extractedData.workExperience.length > 0 && (
                <div className="space-y-4">
                  {candidate.extractedData.workExperience.map((exp, index) => (
                    <div key={index} className="border-l-4 border-brand/30 pl-4">
                      {(exp.position || exp.company) && (
                        <p className="text-ink/80 font-medium">{`${exp.position || ''}${exp.position && exp.company ? ' @ ' : ''}${exp.company || ''}`}</p>
                      )}
                      <p className="text-ink/60 text-sm mb-1">{exp.duration}</p>
                      {exp.description && <p className="text-ink/80 text-sm">{exp.description}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Projects */}
            {(() => {
              const projectsRaw: unknown = candidate.keyProjects ?? candidate.projects ?? candidate.extractedData?.projects;

              if (typeof projectsRaw === 'string' && projectsRaw.trim().length > 0) {
                const projectLines = projectsRaw.split('\n').filter((line: string) => line.trim().length > 0);
                if (projectLines.length > 0) {
                  return (
                    <div className={`border ${skin.edge} ${skin.cardSurface} ${skin.radius} px-4 py-4 sm:px-6 sm:py-5`}>
                      <h3 className={`${skin.cardTitle} mb-3`}>
                        Key Projects
                      </h3>
                      <div className="space-y-3">
                        {projectLines.map((line: string, index: number) => (
                          <div key={index} className="border-l-4 border-brand/30 pl-4">
                            <p className="text-ink/80">{line.trim()}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
              }

              if (Array.isArray(projectsRaw) && projectsRaw.length > 0) {
                return (
                  <div className={`border ${skin.edge} ${skin.cardSurface} ${skin.radius} px-4 py-4 sm:px-6 sm:py-5`}>
                    <h3 className={`${skin.cardTitle} mb-3`}>
                      Projects
                    </h3>
                    <div className="space-y-4">
                      {projectsRaw.map((proj: DocumentData, index: number) => (
                        <div key={index} className="border-l-4 border-brand/30 pl-4">
                          {(proj.name || proj.title) && (
                            <p className="text-ink/80 font-medium">{proj.name || proj.title}</p>
                          )}
                          {proj.description && <p className="text-ink/60 text-sm">{proj.description}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              return null;
            })()}

            {/* Certifications - grey tags, the same recipe as the Recruitment
                Detail page's Required Skills section. */}
            {(() => {
              const certificationsRaw: unknown = candidate.certifications ?? candidate.extractedData?.certifications;

              if (typeof certificationsRaw === 'string' && certificationsRaw.trim().length > 0) {
                const certLines = certificationsRaw.split('\n').filter((line: string) => line.trim().length > 0);
                if (certLines.length > 0) {
                  return (
                    <div className={`border ${skin.edge} ${skin.cardSurface} ${skin.radius} px-4 py-4 sm:px-6 sm:py-5`}>
                      <h3 className={`${skin.cardTitle} mb-3`}>
                        Certifications
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {certLines.map((line: string, index: number) => (
                          <span key={index} className="rounded-lg bg-border px-2 py-1 text-xs font-medium text-ink/70">
                            {line.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                }
              }

              if (Array.isArray(certificationsRaw) && certificationsRaw.length > 0) {
                return (
                  <div className={`border ${skin.edge} ${skin.cardSurface} ${skin.radius} px-4 py-4 sm:px-6 sm:py-5`}>
                    <h3 className={`${skin.cardTitle} mb-3`}>
                      Certifications
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {certificationsRaw.map((cert: DocumentData, index: number) => {
                        const text = typeof cert === 'string' ? cert : (cert.certificate ?? cert.name ?? JSON.stringify(cert));
                        if (!text) return null;
                        return (
                          <span key={index} className="rounded-lg bg-border px-2 py-1 text-xs font-medium text-ink/70">
                            {text}
                            {cert.provider && (
                              <span className="text-ink/50 ml-1">({cert.provider})</span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              return null;
            })()}
            </div>
            </div>
            <div className="h-4 sm:h-6 shrink-0" aria-hidden="true" />
        </div>
      </div>


      {marksheetUrl && <ResumePreviewModal url={marksheetUrl} title="Marksheet Preview" fileName="Marksheet" onClose={() => setMarksheetUrl(null)} />}
      {showResumePreview && candidate.resumeUrl && (
        <ResumePreviewModal
          url={candidate.resumeUrl}
          onClose={() => setShowResumePreview(false)}
          fileName={`${candidate.name || 'Candidate'} Resume`}
          downloadHint={`${CREDIT_COST.download} credits`}
          onBeforeDownload={async () => (await spendCredits('download', { note: candidate.name, label: 'Downloading a resume' })).ok}
        />
      )}

      {showInviteModal && (
        <InterviewInviteModal
          candidate={candidate}
          onClose={() => setShowInviteModal(false)}
          onSent={onInviteSent}
          defaultPostId={activePostId}
        />
      )}
    </div>
  );
}