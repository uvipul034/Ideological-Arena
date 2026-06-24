import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/db/supabase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClassificationChart } from '@/components/dashboard/ClassificationChart';
import { LiveStatus } from '@/components/dashboard/LiveStatus';
import { ActivityLog } from '@/components/dashboard/ActivityLog';
import { BountySection } from '@/components/dashboard/BountySection';
import { OverlordDisplay } from '@/components/dashboard/OverlordDisplay';
import { UserListDialog } from '@/components/dashboard/UserListDialog';
import { OmniSearch } from '@/components/dashboard/OmniSearch';
import { PerformanceAnalytics } from '@/components/dashboard/PerformanceAnalytics';
import { AdvancedFilters } from '@/components/dashboard/AdvancedFilters';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import { ApiDocumentation } from '@/components/dashboard/ApiDocumentation';
import { AccessibilityControls, loadA11ySettings } from '@/components/dashboard/AccessibilityControls';
import { SkeletonTable } from '@/components/dashboard/SkeletonTable';
import { MultiStepWizard } from '@/components/dashboard/MultiStepWizard';
import { DashboardCustomizer, loadLayout } from '@/components/dashboard/DashboardCustomizer';
import { ChatPanel, ChatButton } from '@/components/chat/ChatPanel';
import type { WidgetConfig } from '@/components/dashboard/DashboardCustomizer';
import type { FilterState } from '@/components/dashboard/AdvancedFilters';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { classificationsApi, activitiesApi, profilesApi, postsApi } from '@/db/api';
import { QUADRANT_INFO } from '@/lib/constants/quadrants';
import { toast } from 'sonner';
import {
  TrendingUp, Users, MessageSquare, Activity, Zap, Target, Award,
  PanelLeftClose, PanelLeftOpen, Menu, Volume2, VolumeX, Play,
} from 'lucide-react';
import type { ClassificationData, ActivityLogEntry, QuadrantType } from '@/types';

loadA11ySettings();

// ── Hero Video — plays once with tthe.mpeg audio, then shows poster ──────────
function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);

  const syncAudio = useCallback(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio) return;
    audio.currentTime = video.currentTime;
    if (!muted) audio.play().catch(() => {});
  }, [muted]);

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio) return;

    const handleEnded = () => {
      setEnded(true);
      audio.pause();
    };
    const handlePlay = () => {
      setPlaying(true);
      if (!muted) audio.play().catch(() => {});
    };
    const handlePause = () => {
      audio.pause();
    };

    video.addEventListener('ended', handleEnded);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    return () => {
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, [muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (muted) audio.pause();
    else if (playing && !ended) audio.play().catch(() => {});
  }, [muted, playing, ended]);

  const toggleMute = () => {
    setMuted(m => !m);
  };

  const replay = () => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio) return;
    setEnded(false);
    video.currentTime = 0;
    audio.currentTime = 0;
    video.play().catch(() => {});
  };

  return (
    <div className="relative w-full rounded-2xl overflow-hidden bg-black group">
      {/* Hidden audio track */}
      <audio ref={audioRef} src="/tthe.mpeg" preload="auto" />

      {/* Video — hidden once ended, poster shown instead */}
      <video
        ref={videoRef}
        src="/iaaaa.mp4"
        autoPlay
        muted
        playsInline
        onPlay={syncAudio}
        className={`w-full object-cover max-h-[300px] md:max-h-[380px] transition-opacity duration-500 ${ended ? 'opacity-0 absolute inset-0' : 'opacity-100'}`}
      />

      {/* Poster shown after video ends */}
      {ended && (
        <div className="w-full max-h-[300px] md:max-h-[380px] min-h-[200px] flex items-center justify-center bg-gradient-to-br from-slate-900 via-[#0B132B] to-[#1C2541]">
          <div className="text-center space-y-3 px-6">
            <div className="w-16 h-16 rounded-full glass-card flex items-center justify-center mx-auto shadow-glow-gold">
              <span className="text-2xl font-bold gradient-text">IA</span>
            </div>
            <p className="text-foreground/80 text-sm">The Ideological Arena</p>
            <button
              onClick={replay}
              className="flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-primary hover:shadow-glow-gold transition-all duration-200"
            >
              <Play className="h-3.5 w-3.5" /> Replay
            </button>
          </div>
        </div>
      )}

      {/* Mute/unmute */}
      {!ended && (
        <button
          onClick={toggleMute}
          className="absolute bottom-3 right-3 h-8 w-8 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/70 transition-colors z-10"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      )}

      {/* Corner accents */}
      {!ended && (
        <>
          <div className="absolute top-3 left-3 w-10 h-10 border-l-2 border-t-2 border-green-500/60 rounded-tl-xl animate-pulse pointer-events-none" />
          <div className="absolute top-3 right-3 w-10 h-10 border-r-2 border-t-2 border-blue-500/60 rounded-tr-xl animate-pulse pointer-events-none" style={{ animationDelay: '0.5s' }} />
          <div className="absolute bottom-3 left-3 w-10 h-10 border-l-2 border-b-2 border-red-500/60 rounded-bl-xl animate-pulse pointer-events-none" style={{ animationDelay: '1s' }} />
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background to-transparent pointer-events-none" />
        </>
      )}
    </div>
  );
}

loadA11ySettings();

// ── Sidebar panels — must be module-level (not inside Dashboard) to keep
//    a stable component identity across renders and avoid hook violations.
interface SidebarContentProps {
  onApplyFilters: (f: FilterState) => void;
  onQuickAction: (action: string) => void;
  onClose: () => void;
}

function SidebarContent({ onApplyFilters, onQuickAction, onClose }: SidebarContentProps) {
  return (
    <div className="flex flex-col gap-3 p-3 overflow-y-auto h-full">
      <AdvancedFilters onApply={onApplyFilters} />
      <ActivityFeed />
      <ApiDocumentation />
      <AccessibilityControls />
      <div className="border border-border rounded-lg overflow-hidden">
        <div className="px-3 py-2.5 bg-card">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">Quick Actions</p>
          <div className="space-y-1.5">
            {['Sync Profile', 'Submit Report', 'Export Data'].map(action => (
              <Button key={action} variant="outline" size="sm"
                className="w-full h-7 text-xs justify-start"
                onClick={() => { onQuickAction(action); onClose(); }}>
                <Zap className="h-3 w-3 mr-1.5 text-primary" />{action}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [classificationData, setClassificationData] = useState<ClassificationData[]>([
    { quadrant: 'DDS', count: 0 }, { quadrant: 'PNS', count: 0 },
    { quadrant: 'CML', count: 0 }, { quadrant: 'MV', count: 0 },
  ]);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalPosts, setTotalPosts] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState(0);
  const [recentActivity, setRecentActivity] = useState(0);
  const [selectedQuadrant, setSelectedQuadrant] = useState<QuadrantType | null>(null);
  const [showUserList, setShowUserList] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUserId, setCurrentUserId] = useState('');

  // Layout / sidebar
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState | undefined>(undefined);
  const [layout, setLayout] = useState<WidgetConfig[]>(() => loadLayout());

  // Chat
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadChat, setUnreadChat] = useState(0);

  // Hero video — state no longer needed (HeroVideo is self-contained)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setCurrentUserId(user.id);
    });
    checkAdmin();
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  // Realtime unread chat count
  useEffect(() => {
    if (!currentUserId) return;
    const channel = supabase
      .channel('unread-chat')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        const msg = payload.new as { sender_id: string; receiver_id: string | null };
        if (msg.sender_id !== currentUserId && !chatOpen) {
          setUnreadChat(c => c + 1);
          toast.info('New message received', { duration: 2000 });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [currentUserId, chatOpen]);

  const checkAdmin = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const profile = await profilesApi.getById(user.id);
        setIsAdmin(profile?.role === 'admin');
      }
    } catch (err) { console.error(err); }
  };

  const loadData = async () => {
    try {
      const [stats, activities, profiles] = await Promise.all([
        classificationsApi.getStats(),
        activitiesApi.getAll(50),
        profilesApi.getAll(),
      ]);
      setClassificationData(stats);
      const formatted: ActivityLogEntry[] = activities.map(a => ({
        id: a.id, user_id: a.user_id, timestamp: new Date(a.created_at),
        username: a.profile?.username || 'Unknown',
        quadrant: a.metadata?.quadrant || 'MV',
        action: a.description || a.action_type,
      }));
      setActivityLog(formatted);
      setTotalUsers(profiles?.length || 0);
      setOnlineUsers(profiles?.filter(p => p.is_online).length || 0);
      setRecentActivity(formatted.filter(a => a.timestamp > new Date(Date.now() - 300000)).length);
      const posts = await postsApi.getAll().catch(() => []);
      setTotalPosts(posts?.length || 0);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const getDominantQuadrant = () =>
    classificationData.length ? classificationData.reduce((m, i) => i.count > m.count ? i : m) : null;
  const dominant = getDominantQuadrant();

  const isVisible = (id: WidgetConfig['id']) => (layout.find(l => l.id === id)?.visible ?? true);

  const handleOptimisticAction = (label: string) => {
    const id = toast.loading(`Processing: ${label}…`);
    setTimeout(() => {
      Math.random() > 0.1
        ? toast.success(`${label} completed!`, { id })
        : toast.error(`${label} failed. Please retry.`, { id, action: { label: 'Retry', onClick: () => handleOptimisticAction(label) } });
    }, 800);
  };

  // ── Sidebar panels rendered via module-level SidebarContent component

  return (
    <div className="min-h-screen bg-background">
      {/* ── Top Bar ─────────────────────────────────────── */}
      <div className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-[1600px] mx-auto flex items-center gap-2 px-3 py-2">
          {/* Mobile hamburger */}
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0 md:hidden"
            onClick={() => setMobileSidebarOpen(true)}>
            <Menu className="h-4 w-4" />
          </Button>
          {/* Desktop sidebar toggle */}
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0 hidden md:flex"
            onClick={() => setDesktopSidebarOpen(o => !o)}>
            {desktopSidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </Button>

          <h1 className="text-base font-bold glow-primary shrink-0 hidden md:block">Zenith</h1>

          <div className="flex-1 min-w-0">
            <OmniSearch />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <ChatButton onClick={() => { setChatOpen(true); setUnreadChat(0); }} unreadCount={unreadChat} />
            <ThemeToggle />
            <LiveStatus />
          </div>
        </div>
      </div>

      {/* ── Mobile sidebar Sheet ─────────────────────────── */}
      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="w-72 p-0 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
            <span className="font-semibold text-sm">Dashboard Menu</span>
          </div>
          <div className="flex-1 min-h-0">
            <SidebarContent
              onApplyFilters={f => setFilters(f)}
              onQuickAction={handleOptimisticAction}
              onClose={() => setMobileSidebarOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* ── Body ────────────────────────────────────────── */}
      <div className="max-w-[1600px] mx-auto flex min-h-[calc(100vh-49px)]">
        {/* Desktop sidebar */}
        {desktopSidebarOpen && (
          <aside className="hidden md:flex flex-col w-72 shrink-0 border-r border-border bg-card/40 overflow-y-auto">
            <SidebarContent
              onApplyFilters={f => setFilters(f)}
              onQuickAction={handleOptimisticAction}
              onClose={() => {}}
            />
          </aside>
        )}

        {/* Main content */}
        <div className="flex-1 min-w-0 overflow-x-hidden">
          <div className="p-3 md:p-5 xl:p-6 space-y-5">

            {/* ── Hero Video ────────────────────────────── */}
            <HeroVideo />

            {/* ── Stat Cards ────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Total Users', value: totalUsers, icon: <Users className="h-5 w-5 text-blue-500" />, bg: 'bg-blue-500/10' },
                { label: 'Online Now', value: onlineUsers, icon: <Zap className="h-5 w-5 text-green-500" />, bg: 'bg-green-500/10' },
                { label: 'Total Posts', value: totalPosts, icon: <MessageSquare className="h-5 w-5 text-purple-500" />, bg: 'bg-purple-500/10' },
                { label: 'Recent Activity', value: recentActivity, icon: <Activity className="h-5 w-5 text-orange-500" />, bg: 'bg-orange-500/10' },
              ].map(({ label, value, icon, bg }) => (
                <Card key={label} className="shadow-glow hover:shadow-glow-lg transition-shadow">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-lg ${bg} shrink-0`}>{icon}</div>
                      <div className="min-w-0">
                        <p className="text-lg font-bold">{value}</p>
                        <p className="text-xs text-muted-foreground truncate">{label}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* ── Performance Analytics ─────────────────── */}
            {isVisible('analytics') && <PerformanceAnalytics />}

            {/* ── Widget header ─────────────────────────── */}
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Widgets</h2>
              <DashboardCustomizer layout={layout} onLayoutChange={setLayout} />
            </div>

            {/* ── Main grid ─────────────────────────────── */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
              <div className="xl:col-span-2 space-y-5">
                {isVisible('chart') && (
                  <Card className="shadow-glow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <div>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Target className="h-5 w-5" />
                            Ideological Distribution
                          </CardTitle>
                          <CardDescription>Live quadrant breakdown</CardDescription>
                        </div>
                        {dominant && (
                          <Badge className="text-xs px-2 py-0.5"
                            style={{ backgroundColor: `${QUADRANT_INFO[dominant.quadrant].color}20`, color: QUADRANT_INFO[dominant.quadrant].color, border: `1.5px solid ${QUADRANT_INFO[dominant.quadrant].color}` }}>
                            <TrendingUp className="h-3 w-3 mr-1" />Dominant: {QUADRANT_INFO[dominant.quadrant].name}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-gradient-to-br from-secondary/30 to-secondary/10 rounded-lg p-3 border border-border">
                        <ClassificationChart data={classificationData} />
                      </div>
                      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                        {classificationData.map(item => {
                          const pct = totalUsers > 0 ? (item.count / totalUsers * 100).toFixed(1) : '0';
                          return (
                            <div key={item.quadrant} onClick={() => { setSelectedQuadrant(item.quadrant); setShowUserList(true); }}
                              className="p-3 rounded-lg bg-card border-2 border-border text-center hover:shadow-glow transition-all hover:scale-105 cursor-pointer"
                              style={{ borderColor: `${QUADRANT_INFO[item.quadrant].color}50` }}>
                              <div className="text-2xl font-bold">{item.count}</div>
                              <div className="text-xs font-semibold my-1" style={{ color: QUADRANT_INFO[item.quadrant].color }}>
                                {QUADRANT_INFO[item.quadrant].name}
                              </div>
                              <Progress value={parseFloat(pct)} className="h-1.5" />
                              <p className="text-[10px] text-muted-foreground mt-1">{pct}%</p>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {isVisible('users') && (
                  <Card className="shadow-glow">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Users className="h-4 w-4" />Users Table
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <SkeletonTable filters={filters} />
                    </CardContent>
                  </Card>
                )}

                {isVisible('engagement') && (
                  <Card className="shadow-glow">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Award className="h-4 w-4" />Engagement Metrics
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        { label: 'User Engagement', value: totalUsers > 0 ? (onlineUsers / totalUsers) * 100 : 0 },
                        { label: 'Content Activity', value: totalUsers > 0 ? Math.min((totalPosts / totalUsers) * 10, 100) : 0 },
                        { label: 'Recent Activity Pulse', value: Math.min(recentActivity * 2, 100) },
                      ].map(({ label, value }) => (
                        <div key={label}>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-muted-foreground">{label}</span>
                            <span className="font-semibold">{value.toFixed(1)}%</span>
                          </div>
                          <Progress value={value} className="h-2" />
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>

              <div className="space-y-5">
                {isVisible('overlord') && <OverlordDisplay />}
                {isVisible('activity') && <ActivityLog entries={activityLog} />}
                {isVisible('bounty') && <BountySection />}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Floating elements ────────────────────────────── */}
      <MultiStepWizard />

      <ChatPanel
        open={chatOpen}
        onOpenChange={setChatOpen}
        currentUserId={currentUserId}
        unreadCount={unreadChat}
        onRead={() => setUnreadChat(0)}
      />

      <UserListDialog open={showUserList} onOpenChange={setShowUserList} quadrant={selectedQuadrant} />
    </div>
  );
}
