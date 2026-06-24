import { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, Send, X, Search, Circle, ChevronLeft, Shield, VolumeX as MuteIcon, Volume2 as UnmuteIcon, ShieldCheck, ShieldOff, Trash2, Radio, Users } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string | null;
  content: string;
  is_read: boolean;
  created_at: string;
  sender?: { username: string; role: string; is_muted: boolean; is_mod: boolean };
}

interface Profile {
  id: string;
  username: string;
  role: string;
  is_online: boolean;
  is_muted: boolean;
  is_mod: boolean;
}

function timeStr(d: string) {
  const dt = new Date(d);
  const now = new Date();
  const diff = now.getTime() - dt.getTime();
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
  return dt.toLocaleDateString();
}

function initials(name: string) {
  return name.slice(0, 2).toUpperCase();
}

// ── Premium Message Bubble ───────────────────────────────────────────────────
function MessageBubble({ msg, isOwn, isAdminOrMod, onDelete }: {
  msg: Message;
  isOwn: boolean;
  isAdminOrMod: boolean;
  onDelete?: (id: string) => void;
}) {
  const senderIsAdmin = msg.sender?.role === 'admin';
  const senderIsMod   = msg.sender?.is_mod;
  const senderIsMuted = msg.sender?.is_muted;

  return (
    <div className={`flex gap-2.5 mb-3 group ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <Avatar className="h-7 w-7 shrink-0 mt-1">
        <AvatarFallback className={`text-[10px] font-semibold ${
          senderIsAdmin ? 'bg-primary/20 text-primary' :
          senderIsMod   ? 'bg-secondary/20 text-secondary' :
          'bg-muted text-muted-foreground'
        }`}>
          {initials(msg.sender?.username || '?')}
        </AvatarFallback>
      </Avatar>

      <div className={`flex flex-col gap-0.5 max-w-[72%] ${isOwn ? 'items-end' : 'items-start'}`}>
        {/* Sender name + badges */}
        <div className={`flex items-center gap-1.5 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
          <span className={`text-[11px] font-semibold ${
            senderIsAdmin ? 'text-primary' :
            senderIsMod   ? 'text-secondary' :
            'text-muted-foreground'
          }`}>
            {msg.sender?.username || 'Unknown'}
          </span>
          {senderIsAdmin && (
            <Badge className="text-[9px] h-4 px-1.5 bg-primary/15 text-primary border border-primary/30">
              <ShieldCheck className="h-2.5 w-2.5 mr-0.5" />Admin
            </Badge>
          )}
          {senderIsMod && !senderIsAdmin && (
            <Badge className="text-[9px] h-4 px-1.5 bg-secondary/15 text-secondary border border-secondary/30">
              Mod
            </Badge>
          )}
          {senderIsMuted && (
            <Badge className="text-[9px] h-4 px-1.5 bg-destructive/15 text-destructive border border-destructive/30">
              Muted
            </Badge>
          )}
        </div>

        {/* Bubble */}
        <div className={`relative px-3.5 py-2.5 rounded-2xl text-sm leading-snug shadow-sm ${
          isOwn
            ? 'bg-primary text-primary-foreground rounded-tr-sm'
            : 'bg-card border border-border text-foreground rounded-tl-sm'
        }`}>
          {msg.content}
          {/* Admin delete button */}
          {isAdminOrMod && !isOwn && onDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive/10 text-destructive opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-destructive/20">
                  <X className="h-2.5 w-2.5" />
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete message?</AlertDialogTitle>
                  <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => onDelete(msg.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {/* Timestamp */}
        <span className="text-[10px] text-muted-foreground px-1">{timeStr(msg.created_at)}</span>
      </div>
    </div>
  );
}

interface ChatPanelProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  currentUserId: string;
  unreadCount: number;
  onRead: () => void;
}

export function ChatPanel({ open, onOpenChange, currentUserId, unreadCount, onRead }: ChatPanelProps) {
  const [globalMessages, setGlobalMessages] = useState<Message[]>([]);
  const [dmMessages, setDmMessages] = useState<Message[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [input, setInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sending, setSending] = useState(false);
  const [activeTab, setActiveTab] = useState<'global' | 'dm'>('global');
  const [currentUserRole, setCurrentUserRole] = useState<string>('user');
  const [currentUserIsMod, setCurrentUserIsMod] = useState(false);
  const [currentUserIsMuted, setCurrentUserIsMuted] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const globalBottomRef = useRef<HTMLDivElement>(null);
  const dmBottomRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const isAdminOrMod = currentUserRole === 'admin' || currentUserIsMod;

  const loadGlobal = useCallback(async () => {
    const { data } = await supabase
      .from('chat_messages')
      .select('*, sender:profiles!sender_id(username,role,is_muted,is_mod)')
      .is('receiver_id', null)
      .order('created_at', { ascending: true })
      .limit(100);
    if (data) { setGlobalMessages(data as Message[]); setTimeout(() => scrollToBottom(globalBottomRef), 80); }
  }, []);

  const loadProfiles = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('id,username,role,is_online,is_muted,is_mod').neq('id', currentUserId).order('username');
    if (data) setProfiles(data as Profile[]);
  }, [currentUserId]);

  const loadCurrentUser = useCallback(async () => {
    if (!currentUserId) return;
    const { data } = await supabase.from('profiles').select('role,is_mod,is_muted').eq('id', currentUserId).single();
    if (data) {
      setCurrentUserRole(data.role);
      setCurrentUserIsMod(data.is_mod || false);
      setCurrentUserIsMuted(data.is_muted || false);
    }
  }, [currentUserId]);

  const loadLiveStatus = useCallback(async () => {
    const { data } = await supabase.from('live_sessions').select('is_live').eq('id', 1).maybeSingle();
    if (data) setIsLive(data.is_live ?? false);
  }, []);

  useEffect(() => {
    if (!open) return;
    loadGlobal();
    loadProfiles();
    loadCurrentUser();
    loadLiveStatus();
    onRead();
  }, [open]);

  useEffect(() => {
    if (!open || !selectedUser) return;
    const load = async () => {
      const { data } = await supabase
        .from('chat_messages')
        .select('*, sender:profiles!sender_id(username,role,is_muted,is_mod)')
        .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${selectedUser.id}),and(sender_id.eq.${selectedUser.id},receiver_id.eq.${currentUserId})`)
        .order('created_at', { ascending: true })
        .limit(100);
      if (data) { setDmMessages(data as Message[]); setTimeout(() => scrollToBottom(dmBottomRef), 80); }
    };
    load();
  }, [open, selectedUser, currentUserId]);

  useEffect(() => {
    if (!open || !currentUserId) return;
    const channel = supabase.channel('chat-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, () => {
        loadGlobal();
        if (selectedUser) {
          const load = async () => {
            const { data } = await supabase
              .from('chat_messages')
              .select('*, sender:profiles!sender_id(username,role,is_muted,is_mod)')
              .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${selectedUser.id}),and(sender_id.eq.${selectedUser.id},receiver_id.eq.${currentUserId})`)
              .order('created_at', { ascending: true }).limit(100);
            if (data) { setDmMessages(data as Message[]); setTimeout(() => scrollToBottom(dmBottomRef), 80); }
          };
          load();
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [open, currentUserId, selectedUser, loadGlobal]);

  const sendMessage = async () => {
    if (!input.trim() || sending) return;
    if (currentUserIsMuted) { toast.error('You have been muted by an admin.'); return; }
    setSending(true);
    try {
      await supabase.from('chat_messages').insert({
        sender_id: currentUserId,
        receiver_id: activeTab === 'dm' && selectedUser ? selectedUser.id : null,
        content: input.trim(),
      });
      setInput('');
      if (activeTab === 'global') loadGlobal();
    } catch { toast.error('Failed to send'); } finally { setSending(false); }
  };

  const handleDeleteMessage = async (id: string) => {
    if (!isAdminOrMod) return;
    await supabase.from('chat_messages').delete().eq('id', id);
    loadGlobal();
  };

  const handleMuteToggle = async (userId: string, isMuted: boolean) => {
    if (!isAdminOrMod) return;
    await supabase.from('profiles').update({ is_muted: !isMuted, muted_by: !isMuted ? currentUserId : null, muted_at: !isMuted ? new Date().toISOString() : null }).eq('id', userId);
    toast.success(!isMuted ? 'User muted' : 'User unmuted');
    loadProfiles();
  };

  const handleModToggle = async (userId: string, isMod: boolean) => {
    if (currentUserRole !== 'admin') return;
    await supabase.from('profiles').update({ is_mod: !isMod }).eq('id', userId);
    toast.success(!isMod ? 'Mod role assigned' : 'Mod role removed');
    loadProfiles();
  };

  const handleLiveToggle = async () => {
    if (currentUserRole !== 'admin') return;
    const newLive = !isLive;
    await supabase.from('live_sessions').upsert({ id: 1, is_live: newLive, updated_at: new Date().toISOString() });
    setIsLive(newLive);
    toast.success(newLive ? '🟢 Live session started!' : 'Live session ended');
  };

  const dmConversations = profiles.filter(p =>
    !searchQuery.trim() || p.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const onlineCount = profiles.filter(p => p.is_online).length;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full max-w-sm p-0 flex flex-col border-l border-border/60"
        style={{ background: 'hsl(var(--background))' }}
      >
        {/* ── Header ── */}
        {/* pr-10 reserves space so our content never slides under the auto-close X (absolute right-4 top-4) */}
        <SheetHeader className="px-4 pr-10 py-3 border-b border-border/60">
          <div className="flex items-center justify-between gap-2">
            {/* Left: back button + title + online count */}
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {selectedUser && activeTab === 'dm' ? (
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0 shrink-0" onClick={() => setSelectedUser(null)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              ) : null}
              <SheetTitle className="text-sm font-semibold truncate">
                {selectedUser && activeTab === 'dm' ? selectedUser.username : 'Community Chat'}
              </SheetTitle>
              {selectedUser && activeTab === 'dm' && (
                <Circle className={`h-2 w-2 fill-current shrink-0 ${selectedUser.is_online ? 'text-green-500' : 'text-muted-foreground'}`} />
              )}
              {(!selectedUser || activeTab === 'global') && (
                <span className="text-[11px] text-muted-foreground flex items-center gap-1 shrink-0">
                  <Users className="h-3 w-3" />{onlineCount} online
                </span>
              )}
            </div>

            {/* Right: Live button only — Sheet close X is handled by shadcn automatically */}
            <div className="shrink-0">
              {currentUserRole === 'admin' && (
                <button
                  onClick={handleLiveToggle}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-all duration-200 ${
                    isLive
                      ? 'bg-green-500/15 text-green-700 border border-green-500/40 hover:bg-green-500/25'
                      : 'bg-muted text-muted-foreground border border-border hover:text-foreground'
                  }`}
                  title={isLive ? 'End live session' : 'Start live session'}
                >
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${isLive ? 'bg-green-500 live-dot' : 'bg-muted-foreground'}`} />
                  {isLive ? 'LIVE' : 'Go Live'}
                </button>
              )}
              {currentUserRole !== 'admin' && isLive && (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 text-green-700 border border-green-500/30 text-[11px] font-semibold">
                  <span className="h-2.5 w-2.5 rounded-full bg-green-500 live-dot" />LIVE
                </span>
              )}
            </div>
          </div>
        </SheetHeader>

        {/* Muted notice */}
        {currentUserIsMuted && (
          <div className="px-4 py-2 bg-destructive/8 border-b border-destructive/20 text-destructive text-xs flex items-center gap-1.5">
            <MuteIcon className="h-3.5 w-3.5 shrink-0" />
            You have been muted — message sending is disabled.
          </div>
        )}

        <Tabs value={activeTab} onValueChange={v => { setActiveTab(v as 'global' | 'dm'); setSelectedUser(null); }} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <TabsList className="w-full grid grid-cols-2 rounded-none border-b border-border/60 h-9 bg-muted/30">
            <TabsTrigger value="global" className="text-xs h-full rounded-none data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary">
              Global
            </TabsTrigger>
            <TabsTrigger value="dm" className="text-xs h-full rounded-none gap-1.5 data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary">
              Direct
              {unreadCount > 0 && (
                <Badge className="h-4 text-[9px] px-1 py-0 bg-destructive text-destructive-foreground">{unreadCount}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ── Global Chat ── */}
          <TabsContent value="global" className="flex-1 flex flex-col min-h-0 mt-0">
            <ScrollArea className="flex-1 px-4 py-3">
              {globalMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
                  <MessageCircle className="h-8 w-8 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">No messages yet — say hello!</p>
                </div>
              ) : (
                globalMessages.map(msg => (
                  <MessageBubble
                    key={msg.id}
                    msg={msg}
                    isOwn={msg.sender_id === currentUserId}
                    isAdminOrMod={isAdminOrMod}
                    onDelete={handleDeleteMessage}
                  />
                ))
              )}
              <div ref={globalBottomRef} />
            </ScrollArea>
            <div className="flex gap-2 px-3 py-3 border-t border-border/60 bg-muted/20">
              <Input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                placeholder={currentUserIsMuted ? 'You are muted' : 'Type a message…'}
                className="flex-1 h-9 text-sm bg-background"
                maxLength={1000}
                disabled={currentUserIsMuted}
              />
              <Button size="sm" onClick={sendMessage} disabled={!input.trim() || sending || currentUserIsMuted} className="h-9 w-9 p-0 shrink-0">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </TabsContent>

          {/* ── Direct Messages ── */}
          <TabsContent value="dm" className="flex-1 flex flex-col min-h-0 mt-0 overflow-hidden">
            {!selectedUser ? (
              <div className="flex flex-col min-h-0" style={{ height: '100%' }}>
                {/* Search — fixed, never scrolls */}
                <div className="px-3 py-2 border-b border-border/60 bg-muted/10 shrink-0">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search users…" className="pl-8 h-8 text-xs bg-background" />
                  </div>
                </div>
                {/* Scrollable user list */}
                <div className="flex-1 overflow-y-auto min-h-0">
                  {dmConversations.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground py-10">No users found</p>
                  ) : (
                    dmConversations.map(p => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedUser(p)}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left border-b border-border/40 last:border-0"
                      >
                        <div className="relative shrink-0">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className={`text-xs ${p.role === 'admin' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}>
                              {initials(p.username)}
                            </AvatarFallback>
                          </Avatar>
                          <Circle className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 fill-current ${p.is_online ? 'text-green-500' : 'text-muted-foreground/40'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-sm font-medium truncate">{p.username}</p>
                            {p.role === 'admin' && <Badge className="text-[9px] h-4 px-1 bg-primary/10 text-primary border-primary/30">Admin</Badge>}
                            {p.is_mod && <Badge className="text-[9px] h-4 px-1 bg-secondary/10 text-secondary border-secondary/30">Mod</Badge>}
                            {p.is_muted && <Badge className="text-[9px] h-4 px-1 bg-destructive/10 text-destructive border-destructive/30">Muted</Badge>}
                          </div>
                          <p className={`text-xs ${p.is_online ? 'text-green-600' : 'text-muted-foreground'}`}>
                            {p.is_online ? 'Online' : 'Offline'}
                          </p>
                        </div>
                        {isAdminOrMod && p.role !== 'admin' && (
                          <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                            <button
                              onClick={() => handleMuteToggle(p.id, p.is_muted)}
                              className="h-6 w-6 flex items-center justify-center rounded-lg bg-muted hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                              title={p.is_muted ? 'Unmute' : 'Mute'}
                            >
                              {p.is_muted ? <UnmuteIcon className="h-3 w-3" /> : <MuteIcon className="h-3 w-3" />}
                            </button>
                            {currentUserRole === 'admin' && (
                              <button
                                onClick={() => handleModToggle(p.id, p.is_mod)}
                                className="h-6 w-6 flex items-center justify-center rounded-lg bg-muted hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                                title={p.is_mod ? 'Remove mod' : 'Make mod'}
                              >
                                {p.is_mod ? <ShieldOff className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                              </button>
                            )}
                          </div>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col flex-1 min-h-0">
                <ScrollArea className="flex-1 px-4 py-3">
                  {dmMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
                      <MessageCircle className="h-8 w-8 text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">No messages with {selectedUser.username}</p>
                    </div>
                  ) : (
                    dmMessages.map(msg => (
                      <MessageBubble key={msg.id} msg={msg} isOwn={msg.sender_id === currentUserId} isAdminOrMod={isAdminOrMod} />
                    ))
                  )}
                  <div ref={dmBottomRef} />
                </ScrollArea>
                <div className="flex gap-2 px-3 py-3 border-t border-border/60 bg-muted/20">
                  <Input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    placeholder={currentUserIsMuted ? 'You are muted' : `Message ${selectedUser.username}…`}
                    className="flex-1 h-9 text-sm bg-background"
                    maxLength={1000}
                    disabled={currentUserIsMuted}
                  />
                  <Button size="sm" onClick={sendMessage} disabled={!input.trim() || sending || currentUserIsMuted} className="h-9 w-9 p-0 shrink-0">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

// ── Chat Trigger Button ───────────────────────────────────────────────────────
interface ChatButtonProps { onClick: () => void; unreadCount: number; }
export function ChatButton({ onClick, unreadCount }: ChatButtonProps) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className="relative h-8 w-8 p-0">
      <MessageCircle className="h-4 w-4" />
      {unreadCount > 0 && (
        <Badge className="absolute -top-1 -right-1 h-4 min-w-4 text-[9px] px-1 py-0 bg-destructive text-destructive-foreground">
          {unreadCount > 99 ? '99+' : unreadCount}
        </Badge>
      )}
    </Button>
  );
}
