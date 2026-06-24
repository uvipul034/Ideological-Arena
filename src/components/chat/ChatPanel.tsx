import { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, Send, X, Search, Circle, ChevronLeft, Shield, VolumeX as MuteIcon, Volume2 as UnmuteIcon, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';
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
  const globalBottomRef = useRef<HTMLDivElement>(null);
  const dmBottomRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const isAdminOrMod = currentUserRole === 'admin' || currentUserIsMod;

  const loadGlobal = useCallback(async () => {
    const { data } = await supabase
      .from('chat_messages')
      .select('*, sender:profiles!chat_messages_sender_id_fkey(username, role, is_muted, is_mod)')
      .is('receiver_id', null)
      .order('created_at', { ascending: true })
      .limit(100);
    if (data) setGlobalMessages(data as Message[]);
  }, []);

  const loadDM = useCallback(async (otherId: string) => {
    const { data } = await supabase
      .from('chat_messages')
      .select('*, sender:profiles!chat_messages_sender_id_fkey(username, role, is_muted, is_mod)')
      .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${currentUserId})`)
      .order('created_at', { ascending: true })
      .limit(100);
    if (data) {
      setDmMessages(data as Message[]);
      await supabase.from('chat_messages')
        .update({ is_read: true })
        .eq('sender_id', otherId)
        .eq('receiver_id', currentUserId)
        .eq('is_read', false);
      onRead();
    }
  }, [currentUserId, onRead]);

  const loadProfiles = useCallback(async () => {
    const { data } = await supabase
      .from('profiles')
      .select('id, username, role, is_online, is_muted, is_mod')
      .neq('id', currentUserId)
      .limit(50);
    if (data) setProfiles(data as Profile[]);
  }, [currentUserId]);

  const loadCurrentUser = useCallback(async () => {
    const { data } = await supabase
      .from('profiles')
      .select('role, is_mod, is_muted')
      .eq('id', currentUserId)
      .single();
    if (data) {
      setCurrentUserRole(data.role);
      setCurrentUserIsMod(data.is_mod);
      setCurrentUserIsMuted(data.is_muted);
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!open) return;
    loadGlobal();
    loadProfiles();
    loadCurrentUser();
    onRead();
  }, [open, loadGlobal, loadProfiles, loadCurrentUser, onRead]);

  useEffect(() => {
    if (open && selectedUser) loadDM(selectedUser.id);
  }, [selectedUser, open, loadDM]);

  useEffect(() => {
    if (!open || !currentUserId) return;
    const channel = supabase
      .channel('chat-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        const msg = payload.new as Message;
        if (!msg.receiver_id) {
          loadGlobal();
          setTimeout(() => scrollToBottom(globalBottomRef), 100);
        } else if (selectedUser && (msg.sender_id === selectedUser.id || msg.receiver_id === selectedUser.id)) {
          loadDM(selectedUser.id);
          setTimeout(() => scrollToBottom(dmBottomRef), 100);
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, () => {
        loadProfiles();
        loadCurrentUser();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [open, currentUserId, selectedUser, loadGlobal, loadDM, loadProfiles, loadCurrentUser]);

  useEffect(() => {
    if (open) setTimeout(() => scrollToBottom(globalBottomRef), 200);
  }, [globalMessages, open]);

  useEffect(() => {
    if (open && selectedUser) setTimeout(() => scrollToBottom(dmBottomRef), 200);
  }, [dmMessages, open, selectedUser]);

  const sendMessage = async () => {
    if (!input.trim() || sending) return;
    if (currentUserIsMuted) { toast.error('You have been muted by an admin.'); return; }
    const content = input.trim();
    setInput('');
    setSending(true);
    try {
      const payload: Record<string, unknown> = { sender_id: currentUserId, content };
      if (activeTab === 'dm' && selectedUser) payload.receiver_id = selectedUser.id;
      const { error } = await supabase.from('chat_messages').insert(payload);
      if (error) throw error;
    } catch {
      toast.error('Failed to send message');
      setInput(content);
    } finally {
      setSending(false);
    }
  };

  const handleMuteToggle = async (userId: string, currentlyMuted: boolean) => {
    if (!isAdminOrMod) return;
    const { error } = await supabase.from('profiles').update({
      is_muted: !currentlyMuted,
      muted_by: !currentlyMuted ? currentUserId : null,
      muted_at: !currentlyMuted ? new Date().toISOString() : null,
    }).eq('id', userId);
    if (error) toast.error('Failed to update mute status');
    else {
      toast.success(currentlyMuted ? 'User unmuted' : 'User muted');
      loadProfiles();
      loadGlobal();
    }
  };

  const handleModToggle = async (userId: string, currentlyMod: boolean) => {
    if (currentUserRole !== 'admin') return;
    const { error } = await supabase.from('profiles').update({ is_mod: !currentlyMod }).eq('id', userId);
    if (error) toast.error('Failed to update mod status');
    else {
      toast.success(currentlyMod ? 'Mod role removed' : 'User promoted to mod');
      loadProfiles();
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!isAdminOrMod) return;
    const { error } = await supabase.from('chat_messages').delete().eq('id', msgId);
    if (error) toast.error('Failed to delete message');
    else {
      toast.success('Message deleted');
      loadGlobal();
    }
  };

  const filteredProfiles = profiles.filter(p =>
    !searchQuery || p.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const dmConversations = filteredProfiles;

  const MessageBubble = ({ msg, isOwn }: { msg: Message; isOwn: boolean }) => {
    const senderIsMuted = msg.sender?.is_muted;
    const senderIsMod = msg.sender?.is_mod;
    const senderIsAdmin = msg.sender?.role === 'admin';
    return (
      <div className={`flex gap-2 mb-3 group ${isOwn ? 'flex-row-reverse' : ''}`}>
        <Avatar className="h-7 w-7 shrink-0 mt-0.5">
          <AvatarFallback className="text-[10px] bg-primary/20 text-primary">
            {initials(msg.sender?.username || '?')}
          </AvatarFallback>
        </Avatar>
        <div className={`max-w-[75%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
          {!isOwn && (
            <div className="flex items-center gap-1 mb-0.5 ml-1">
              <span className="text-[10px] text-muted-foreground">{msg.sender?.username}</span>
              {senderIsAdmin && <span className="text-[9px] font-semibold text-primary">Admin</span>}
              {senderIsMod && !senderIsAdmin && <span className="text-[9px] font-semibold text-secondary">Mod</span>}
              {senderIsMuted && <span className="text-[9px] text-destructive">Muted</span>}
            </div>
          )}
          <div className={`px-3 py-2 rounded-2xl text-sm break-words ${
            isOwn
              ? 'bg-primary text-primary-foreground rounded-tr-sm'
              : 'bg-muted text-foreground rounded-tl-sm'
          }`}>
            {msg.content}
          </div>
          <div className="flex items-center gap-1 mt-0.5 mx-1">
            <span className="text-[10px] text-muted-foreground">{timeStr(msg.created_at)}</span>
            {/* Admin/mod actions on hover */}
            {isAdminOrMod && !isOwn && (
              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5">
                <button
                  onClick={() => handleMuteToggle(msg.sender_id, !!senderIsMuted)}
                  className="h-4 w-4 flex items-center justify-center rounded text-muted-foreground hover:text-destructive transition-colors"
                  title={senderIsMuted ? 'Unmute user' : 'Mute user'}
                >
                  {senderIsMuted ? <UnmuteIcon className="h-3 w-3" /> : <MuteIcon className="h-3 w-3" />}
                </button>
                {currentUserRole === 'admin' && (
                  <button
                    onClick={() => handleModToggle(msg.sender_id, !!senderIsMod)}
                    className="h-4 w-4 flex items-center justify-center rounded text-muted-foreground hover:text-primary transition-colors"
                    title={senderIsMod ? 'Remove mod' : 'Make mod'}
                  >
                    {senderIsMod ? <ShieldOff className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
                  </button>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button className="h-4 w-4 flex items-center justify-center rounded text-muted-foreground hover:text-destructive transition-colors" title="Delete message">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Message</AlertDialogTitle>
                      <AlertDialogDescription>Remove this message permanently?</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDeleteMessage(msg.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-sm p-0 flex flex-col glass-strong border-l border-white/10">
        <SheetHeader className="px-4 py-3 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {selectedUser && activeTab === 'dm' && (
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setSelectedUser(null)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              )}
              <SheetTitle className="text-base">
                {selectedUser && activeTab === 'dm' ? selectedUser.username : 'Chat'}
              </SheetTitle>
              {selectedUser && activeTab === 'dm' && (
                <Circle className={`h-2 w-2 fill-current ${selectedUser.is_online ? 'text-green-500' : 'text-muted-foreground'}`} />
              )}
            </div>
          </div>
        </SheetHeader>

        {/* Muted notice for current user */}
        {currentUserIsMuted && (
          <div className="px-4 py-2 bg-destructive/10 border-b border-destructive/20 text-destructive text-xs flex items-center gap-1.5">
            <MuteIcon className="h-3.5 w-3.5" />
            You have been muted. Message sending is disabled.
          </div>
        )}

        <Tabs value={activeTab} onValueChange={v => { setActiveTab(v as 'global' | 'dm'); setSelectedUser(null); }} className="flex flex-col flex-1 min-h-0">
          <TabsList className="w-full grid grid-cols-2 rounded-none border-b border-white/10 h-9 bg-muted/20">
            <TabsTrigger value="global" className="text-xs h-full rounded-none">Global Chat</TabsTrigger>
            <TabsTrigger value="dm" className="text-xs h-full rounded-none gap-1.5">
              Direct Messages
              {unreadCount > 0 && <Badge className="h-4 text-[9px] px-1 py-0 bg-destructive text-destructive-foreground">{unreadCount}</Badge>}
            </TabsTrigger>
          </TabsList>

          {/* ── Global Chat ── */}
          <TabsContent value="global" className="flex-1 flex flex-col min-h-0 mt-0">
            <ScrollArea className="flex-1 px-3 py-2">
              {globalMessages.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">No messages yet. Say hello!</p>
              ) : globalMessages.map(msg => (
                <MessageBubble key={msg.id} msg={msg} isOwn={msg.sender_id === currentUserId} />
              ))}
              <div ref={globalBottomRef} />
            </ScrollArea>
            <div className="flex gap-2 px-3 py-3 border-t border-white/10">
              <Input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                placeholder={currentUserIsMuted ? 'You are muted' : 'Type a message…'}
                className="flex-1 h-9 text-sm glass-subtle"
                maxLength={1000}
                disabled={currentUserIsMuted}
              />
              <Button size="sm" onClick={sendMessage} disabled={!input.trim() || sending || currentUserIsMuted} className="h-9 w-9 p-0 shrink-0">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </TabsContent>

          {/* ── Direct Messages ── */}
          <TabsContent value="dm" className="flex-1 flex flex-col min-h-0 mt-0">
            {!selectedUser ? (
              <div className="flex flex-col min-h-0 flex-1">
                <div className="px-3 py-2 border-b border-white/10">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search users…"
                      className="pl-8 h-8 text-xs glass-subtle"
                    />
                  </div>
                </div>
                <ScrollArea className="flex-1">
                  {dmConversations.map(p => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedUser(p)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left border-b border-white/5 last:border-0"
                    >
                      <div className="relative shrink-0">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="text-xs bg-primary/20 text-primary">{initials(p.username)}</AvatarFallback>
                        </Avatar>
                        <Circle className={`absolute bottom-0 right-0 h-2.5 w-2.5 fill-current ${p.is_online ? 'text-green-500' : 'text-muted-foreground'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-medium truncate">{p.username}</p>
                          {p.role === 'admin' && <Badge className="text-[9px] h-4 px-1 bg-primary/20 text-primary border-primary/30">Admin</Badge>}
                          {p.is_mod && <Badge className="text-[9px] h-4 px-1 bg-secondary/20 text-secondary border-secondary/30">Mod</Badge>}
                          {p.is_muted && <Badge className="text-[9px] h-4 px-1 bg-destructive/20 text-destructive border-destructive/30">Muted</Badge>}
                        </div>
                        <p className={`text-xs ${p.is_online ? 'text-green-500' : 'text-muted-foreground'}`}>
                          {p.is_online ? 'Online' : 'Offline'}
                        </p>
                      </div>
                      {/* Quick mute/mod for admin in user list */}
                      {isAdminOrMod && p.role !== 'admin' && (
                        <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => handleMuteToggle(p.id, p.is_muted)}
                            className="h-6 w-6 flex items-center justify-center rounded glass-subtle text-muted-foreground hover:text-destructive transition-colors"
                            title={p.is_muted ? 'Unmute' : 'Mute'}
                          >
                            {p.is_muted ? <UnmuteIcon className="h-3 w-3" /> : <MuteIcon className="h-3 w-3" />}
                          </button>
                          {currentUserRole === 'admin' && (
                            <button
                              onClick={() => handleModToggle(p.id, p.is_mod)}
                              className="h-6 w-6 flex items-center justify-center rounded glass-subtle text-muted-foreground hover:text-primary transition-colors"
                              title={p.is_mod ? 'Remove mod' : 'Make mod'}
                            >
                              {p.is_mod ? <ShieldOff className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                            </button>
                          )}
                        </div>
                      )}
                    </button>
                  ))}
                  {dmConversations.length === 0 && (
                    <p className="text-center text-sm text-muted-foreground py-8">No users found</p>
                  )}
                </ScrollArea>
              </div>
            ) : (
              <div className="flex flex-col flex-1 min-h-0">
                <ScrollArea className="flex-1 px-3 py-2">
                  {dmMessages.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground py-8">
                      No messages yet with {selectedUser.username}
                    </p>
                  ) : dmMessages.map(msg => (
                    <MessageBubble key={msg.id} msg={msg} isOwn={msg.sender_id === currentUserId} />
                  ))}
                  <div ref={dmBottomRef} />
                </ScrollArea>
                <div className="flex gap-2 px-3 py-3 border-t border-white/10">
                  <Input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    placeholder={currentUserIsMuted ? 'You are muted' : `Message ${selectedUser.username}…`}
                    className="flex-1 h-9 text-sm glass-subtle"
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

// ── Chat Trigger Button (exported for use in top bar) ─────────────
interface ChatButtonProps {
  onClick: () => void;
  unreadCount: number;
}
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
