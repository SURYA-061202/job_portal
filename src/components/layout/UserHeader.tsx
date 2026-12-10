import { useNavigate, Link, useLocation } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { clearReturnTo } from '@/lib/session';
import { auth } from '@/lib/firebase';
import { checkJobAlerts } from '@/lib/jobAlerts';
import MessagesButton from '@/components/messages/MessagesButton';
import { LogOut, Menu, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import popup from '@/components/ui/Popup';
import NotificationBell from './NotificationBell';
import { useSkin, FOCUS } from '@/styles/skin';


export default function UserHeader() {
    const navigate = useNavigate();
    const location = useLocation();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const skin = useSkin();

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Signed-in id, kept in state so the job alert check works after a hard refresh too.
    const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);

    useEffect(() => onAuthStateChanged(auth, (user) => {
        setUid(user?.uid ?? null);
        // Leaves a notification for any saved search that has new matching jobs.
        if (user) void checkJobAlerts();
    }), []);

    // Keep looking while the page stays open: every couple of minutes, and the
    // moment the person comes back to this tab.
    useEffect(() => {
        if (!uid) return;
        const run = () => { if (document.visibilityState === 'visible') void checkJobAlerts(); };
        const timer = window.setInterval(run, 2 * 60 * 1000);
        document.addEventListener('visibilitychange', run);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', run);
        };
    }, [uid]);

    const isActive = (path: string) => {
        const [pathName, query = ''] = path.split('?');
        if (location.pathname !== pathName) return false;

        const currentTab = new URLSearchParams(location.search).get('tab') || 'profile';
        const targetTab = new URLSearchParams(query).get('tab') || 'profile';
        return currentTab === targetTab;
    };

    const handleLogout = async () => {
        try {
            await signOut(auth);
            // A deliberate logout should not bounce back to the last job.
            clearReturnTo();
            navigate('/');
            popup.success('Logged out successfully');
        } catch (error) {
            console.error('Error signing out:', error);
            popup.error('Failed to log out');
        }
    };

    const navLinks = [
        { to: '/home?tab=profile', label: 'Profile' },
        { to: '/home?tab=jobs', label: 'Find Jobs' },
        { to: '/home?tab=applications', label: 'Applied Jobs' },
        { to: '/home?tab=recommendations', label: 'Profile Insights' },
        { to: '/personalized-cv', label: 'CV Creation' },
        { to: '/home?tab=help', label: 'Help' },
    ];

    return (
        <header 
            className={`sticky top-0 z-50 transition-all duration-300 ${
                scrolled
                ? `${skin.surface} backdrop-blur-md border-b ${skin.edge} shadow-sm py-2`
                : `${skin.surface} border-b ${skin.edge} py-2`
            }`}
        >
            <div className="w-full px-6 lg:px-12">
                <div className="flex justify-between items-center">
                    {/* Left Side - Logo and Desktop Navigation */}
                    <div className="flex items-center gap-10">
                        <Link to="/home" className="flex items-center gap-2 group -ml-2">
                            <img
                                src="/images/indianinfra.png"
                                alt=""
                                aria-hidden="true"
                                width={108}
                                height={102}
                                className="h-7 w-auto object-contain sm:h-8"
                            />
                            <div className="flex items-center gap-1 font-outfit text-xl font-bold tracking-tighter">
                                <span className="text-brand">Indian</span>
                                <span className="text-ink">Infra</span>
                                <span className="text-ink">Jobs</span>
                            </div>
                        </Link>

                        <nav className="hidden md:flex items-center gap-5 xl:gap-8">
                            {navLinks.map((link) => (
                                <div key={link.to} className="relative group/nav">
                                    <Link
                                        to={link.to}
                                        className={`flex items-center gap-2 text-sm font-semibold transition-all relative py-3 ${
                                            isActive(link.to) ? 'text-brand' : 'text-ink/60 hover:text-brand'
                                        }`}
                                    >
                                        <span className="relative">
                                            {link.label}
                                            {isActive(link.to) && (
                                                <span
                                                    aria-hidden="true"
                                                    className="absolute -bottom-1 left-0 h-0.5 w-full bg-brand"
                                                />
                                            )}
                                        </span>
                                    </Link>
                                </div>
                            ))}
                        </nav>
                    </div>

                    {/* Right Side - Actions (Desktop) */}
                    <div className="hidden md:flex items-center gap-2">
                        <MessagesButton variant="user" />
                        <NotificationBell />
                        <button
                            onClick={handleLogout}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-destructive bg-surface text-destructive rounded-lg transition-all hover:bg-destructive/10 ${FOCUS}`}
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Logout</span>
                        </button>
                    </div>

                    {/* Mobile Menu Button */}
                    <div className="md:hidden flex items-center">
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className={`p-2 text-ink/60 hover:bg-ink/5 hover:text-ink ${skin.radius} transition-all ${FOCUS}`}
                        >
                            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu Overlay */}
            <div className={`md:hidden absolute top-full left-0 w-full ${skin.surface} border-b ${skin.edge} ${skin.shadow} transition-all duration-300 origin-top ${isMenuOpen ? 'scale-y-100 opacity-100 pointer-events-auto' : 'scale-y-0 opacity-0 pointer-events-none'
                }`}>
                <div className="px-6 py-4 flex flex-col gap-2">
                    {navLinks.map((link) => (
                        <Link
                            key={link.to}
                            to={link.to}
                            onClick={() => setIsMenuOpen(false)}
                            className={`flex items-center p-4 ${skin.radius} transition-all ${
                                isActive(link.to)
                                ? 'bg-brand/10 text-brand font-bold'
                                : 'text-ink/60 hover:bg-ink/5'
                            }`}
                        >
                            <span className="text-base">{link.label}</span>                        </Link>
                    ))}
                    <div className="h-px bg-border my-2"></div>
                    <div className={`flex items-center gap-3 p-4 ${skin.radius} text-ink/60`}>
                        <MessagesButton variant="user" />
                        <span className="text-base font-medium">Messages</span>
                    </div>
                    <div className={`flex items-center gap-3 p-4 ${skin.radius} text-ink/60`}>
                        <NotificationBell />
                        <span className="text-base font-medium">Notifications</span>
                    </div>
                    <button
                        onClick={() => {
                            setIsMenuOpen(false);
                            handleLogout();
                        }}
                        className={`flex items-center gap-4 p-4 ${skin.radius} border border-destructive bg-surface text-destructive hover:bg-destructive/10 transition-all text-left w-full ${FOCUS}`}
                    >
                        <LogOut className="w-5 h-5" />
                        <span className="text-base font-medium">Logout</span>
                    </button>
                </div>
            </div>
        </header>
    );
}
