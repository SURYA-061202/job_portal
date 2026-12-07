import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import LoginPage from '@/components/auth/LoginPage';
import { destinationAfterSignIn } from '@/lib/session';
import { useSkin } from '@/styles/skin';

export default function Home() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [checking, setChecking] = useState(true);
  const skin = useSkin();

  useEffect(() => {
    const cid = searchParams.get('candidateId');
    if (cid) {
      navigate(`/interview?candidateId=${cid}`, { replace: true });
      return;
    }

    let cancelled = false;
    void auth.authStateReady().then(async () => {
      const user = auth.currentUser;
      if (user) {
        let role: string | undefined;
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          role = userDoc.data()?.role;
        } catch (error) {
          console.error('Error fetching user role:', error);
        }
        if (!cancelled) navigate(destinationAfterSignIn(role), { replace: true });
        return;
      }
      if (!cancelled) setChecking(false);
    });

    return () => { cancelled = true; };
  }, [navigate, searchParams]);

  if (checking) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${skin.canvas}`}>
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-brand" />
      </div>
    );
  }

  return <LoginPage />;
} 