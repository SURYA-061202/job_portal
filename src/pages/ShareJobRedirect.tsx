import { Navigate, useLocation, useParams } from 'react-router-dom';

/**
 * `/share/job/{id}/{slug}` is normally answered by the jobSharePreview Cloud
 * Function (link-preview tags, then a hop to the job). When the SPA gets the
 * path instead — local dev, or the function not deployed — forward to the job
 * page here, keeping `?ref=` so the referral still counts.
 */
export default function ShareJobRedirect() {
    const { jobId } = useParams<{ jobId: string }>();
    const { search } = useLocation();
    if (!jobId) return <Navigate to="/jobs" replace />;
    return <Navigate to={`/job/${encodeURIComponent(jobId)}${search}`} replace />;
}
