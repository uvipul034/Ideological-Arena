import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { 
  profilesApi, 
  postsApi, 
  tasksApi, 
  activitiesApi, 
  adminApi,
  notificationsApi 
} from '@/db/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { 
  Shield, 
  Users, 
  FileText, 
  CheckCircle, 
  XCircle, 
  Loader2,
  UserCog,
  ListTodo,
  Activity,
  BarChart3,
  Plus,
  Send,
  Award,
  X,
  ChevronDown,
  ChevronUp,
  Settings,
  Eye,
  Trash2,
  Ban,
  UserCheck,
  Zap
} from 'lucide-react';

import VerificationBadgeIcon, { badgeConfig } from '@/components/ui/verification-badge';
import type { Profile, Post, Task, AdminStats } from '@/types';

export default function Admin() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [users, setUsers] = useState<Profile[]>([]);
  const [pendingPosts, setPendingPosts] = useState<Post[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [activeTab, setActiveTab] = useState('users');
  
  // Dialog states
  const [usersDialogOpen, setUsersDialogOpen] = useState(false);
  const [postsDialogOpen, setPostsDialogOpen] = useState(false);
  const [tasksDialogOpen, setTasksDialogOpen] = useState(false);
  const [activitiesDialogOpen, setActivitiesDialogOpen] = useState(false);
  const [onlineUsersDialogOpen, setOnlineUsersDialogOpen] = useState(false);
  
  // Collapsible states for each section
  const [isUsersExpanded, setIsUsersExpanded] = useState(true);
  const [isPostsExpanded, setIsPostsExpanded] = useState(true);
  const [isTasksExpanded, setIsTasksExpanded] = useState(true);
  const [isActivitiesExpanded, setIsActivitiesExpanded] = useState(true);
  
  const navigate = useNavigate();
  const { toast } = useToast();

  // Task creation form
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: ''
  });

  useEffect(() => {
    checkAdminAccess();
    
    // Set up polling for real-time updates every 5 seconds
    const pollInterval = setInterval(() => {
      if (profile?.role === 'admin') {
        loadAllData();
      }
    }, 5000);
    
    return () => clearInterval(pollInterval);
  }, [profile?.role]);

  const checkAdminAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      const profileData = await profilesApi.getById(user.id);
      if (!profileData || profileData.role !== 'admin') {
        toast({
          title: 'Access Denied',
          description: 'You do not have Overlord privileges',
          variant: 'destructive'
        });
        navigate('/');
        return;
      }

      setProfile(profileData);
      await loadAllData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const loadAllData = async () => {
    try {
      const [usersData, postsData, tasksData, activitiesData, statsData] = await Promise.all([
        profilesApi.getAll(),
        postsApi.getPending(),
        tasksApi.getAll(),
        activitiesApi.getAll(100),
        adminApi.getStats()
      ]);

      setUsers(usersData);
      setPendingPosts(postsData);
      setAllTasks(tasksData);
      setRecentActivities(activitiesData);
      setStats(statsData);
    } catch (error: any) {
      toast({
        title: 'Error loading data',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleModeratePost = async (postId: string, status: 'approved' | 'rejected') => {
    if (!profile) return;

    try {
      await postsApi.moderate(postId, status, profile.id);
      toast({
        title: 'Success',
        description: `Post ${status}`
      });
      await loadAllData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleAssignTask = async () => {
    if (!profile || !selectedUser || !taskForm.title) {
      toast({
        title: 'Error',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    try {
      await tasksApi.assign(
        taskForm.title,
        taskForm.description,
        selectedUser,
        profile.id,
        taskForm.priority,
        taskForm.dueDate || undefined
      );

      toast({
        title: 'Success',
        description: 'Task assigned successfully'
      });

      // Reset form
      setTaskForm({
        title: '',
        description: '',
        priority: 'medium',
        dueDate: ''
      });
      setSelectedUser('');

      await loadAllData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleCreateActivity = async (userId: string, actionType: string, description: string) => {
    try {
      await activitiesApi.create(userId, actionType, description);
      toast({
        title: 'Success',
        description: 'Activity created'
      });
      await loadAllData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleSendNotification = async (userId: string, title: string, message: string) => {
    try {
      await notificationsApi.create(userId, title, message, 'admin');
      toast({
        title: 'Success',
        description: 'Notification sent'
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleAssignQuadrant = async (userId: string, quadrant: string) => {
    try {
      await adminApi.assignQuadrant(userId, quadrant as any, 100);
      toast({
        title: 'Success',
        description: `User assigned to ${quadrant} quadrant`
      });
      await loadAllData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleAssignVerificationBadge = async (userId: string, badge: 'green' | 'blue' | 'orange' | 'red' | null) => {
    try {
      await adminApi.assignVerificationBadge(userId, badge);
      toast({
        title: 'Success',
        description: badge ? `Verification badge assigned` : 'Verification badge removed'
      });
      await loadAllData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleRemoveUser = async (userId: string) => {
    try {
      await adminApi.removeUser(userId);
      toast({
        title: 'Success',
        description: 'User removed from application'
      });
      await loadAllData();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const handleToggleOnlineStatus = async (isOnline: boolean) => {
    try {
      if (!profile?.id) return;
      
      await profilesApi.updateOnlineStatus(profile.id, isOnline);
      
      setProfile(prev => prev ? { ...prev, is_online: isOnline } : null);
      
      toast({
        title: 'Success',
        description: `You are now ${isOnline ? 'online' : 'offline'}`
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 xl:p-8">
      <div className="max-w-7xl mx-auto flex flex-col space-y-6 pb-20">
        {/* Modern Header with Gradient */}
        <Card className="border-primary/20 shadow-2xl overflow-hidden flex-shrink-0">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-secondary/10 to-primary/10 opacity-50" />
          <CardHeader className="relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse" />
                  <div className="relative bg-gradient-to-br from-primary to-secondary p-3 rounded-xl shadow-lg">
                    <Shield className="h-8 w-8 text-primary-foreground" />
                  </div>
                </div>
                <div>
                  <CardTitle className="text-4xl font-bold bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent">
                    Admin Command Center
                  </CardTitle>
                  <CardDescription className="text-base mt-1">
                    Full control over Ideological Arena
                  </CardDescription>
                </div>
              </div>
              <div className="hidden xl:flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 border border-primary/20">
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm font-medium">System Active</span>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Statistics Overview */}
        {stats && (
          <div className="grid grid-cols-2 xl:grid-cols-5 gap-4 flex-shrink-0">
            <Card 
              className="relative overflow-hidden border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-xl hover:scale-105 cursor-pointer group"
              onClick={() => setUsersDialogOpen(true)}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <CardHeader className="pb-2 relative">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors">
                    <Users className="h-4 w-4 text-blue-500" />
                  </div>
                  Total Users
                </CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <div className="text-3xl font-bold bg-gradient-to-r from-blue-500 to-blue-600 bg-clip-text text-transparent">
                  {stats.total_users}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Click to view details</p>
              </CardContent>
            </Card>
            
            <Card 
              className="relative overflow-hidden border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-xl hover:scale-105 cursor-pointer group"
              onClick={() => setPostsDialogOpen(true)}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <CardHeader className="pb-2 relative">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-yellow-500/10 group-hover:bg-yellow-500/20 transition-colors">
                    <FileText className="h-4 w-4 text-yellow-500" />
                  </div>
                  Pending Posts
                </CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <div className="text-3xl font-bold bg-gradient-to-r from-yellow-500 to-yellow-600 bg-clip-text text-transparent">
                  {stats.pending_posts}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Click to review</p>
              </CardContent>
            </Card>
            
            <Card 
              className="relative overflow-hidden border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-xl hover:scale-105 cursor-pointer group"
              onClick={() => setTasksDialogOpen(true)}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <CardHeader className="pb-2 relative">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-green-500/10 group-hover:bg-green-500/20 transition-colors">
                    <ListTodo className="h-4 w-4 text-green-500" />
                  </div>
                  Active Tasks
                </CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <div className="text-3xl font-bold bg-gradient-to-r from-green-500 to-green-600 bg-clip-text text-transparent">
                  {stats.pending_tasks}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Click to manage</p>
              </CardContent>
            </Card>
            
            <Card 
              className="relative overflow-hidden border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-xl hover:scale-105 cursor-pointer group"
              onClick={() => setActivitiesDialogOpen(true)}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <CardHeader className="pb-2 relative">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors">
                    <Activity className="h-4 w-4 text-purple-500" />
                  </div>
                  Total Activities
                </CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <div className="text-3xl font-bold bg-gradient-to-r from-purple-500 to-purple-600 bg-clip-text text-transparent">
                  {stats.total_activities}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Click to view log</p>
              </CardContent>
            </Card>
            
            <Card 
              className="relative overflow-hidden border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-xl hover:scale-105 cursor-pointer group"
              onClick={() => setOnlineUsersDialogOpen(true)}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <CardHeader className="pb-2 relative">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-green-500/10 group-hover:bg-green-500/20 transition-colors">
                    <Zap className="h-4 w-4 text-green-500" />
                  </div>
                  Online Users
                </CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <div className="text-3xl font-bold bg-gradient-to-r from-green-500 to-emerald-600 bg-clip-text text-transparent">
                  {users.filter(u => u.is_online).length}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Click to view who's online</p>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex flex-col">
          <div className="w-full overflow-x-auto pb-2 flex-shrink-0">
            <TabsList className="inline-flex w-auto min-w-full md:grid md:grid-cols-6 gap-2">
              <TabsTrigger value="users" className="flex items-center justify-center gap-1 flex-shrink-0">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Users</span>
              </TabsTrigger>
              <TabsTrigger value="posts" className="flex items-center justify-center gap-1 flex-shrink-0">
                <FileText className="h-4 w-4" />
                <span className="hidden sm:inline">Posts</span>
              </TabsTrigger>
              <TabsTrigger value="tasks" className="flex items-center justify-center gap-1 flex-shrink-0">
                <ListTodo className="h-4 w-4" />
                <span className="hidden sm:inline">Tasks</span>
              </TabsTrigger>
              <TabsTrigger value="activities" className="flex items-center justify-center gap-1 flex-shrink-0">
                <Activity className="h-4 w-4" />
                <span className="hidden sm:inline">Activities</span>
              </TabsTrigger>
              <TabsTrigger value="control" className="flex items-center justify-center gap-1 flex-shrink-0">
                <BarChart3 className="h-4 w-4" />
                <span className="hidden sm:inline">Control</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center justify-center gap-1 flex-shrink-0">
                <Settings className="h-4 w-4" />
                <span className="hidden sm:inline">Settings</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Users Management */}
          <TabsContent value="users" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>User Management</CardTitle>
                    <CardDescription>Manage user roles, quadrants, and permissions</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsUsersExpanded(!isUsersExpanded)}
                    className="h-8 w-8"
                  >
                    {isUsersExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </div>
              </CardHeader>
              {isUsersExpanded && (
              <CardContent>
                <ScrollArea className="h-[70vh] xl:h-[600px]">
                  <div className="space-y-3 pb-4 pr-4">
                    {users.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No users found</p>
                      </div>
                    ) : (
                      users.map((user) => (
                      <div
                        key={user.id}
                        className="p-4 rounded-lg border border-border bg-secondary/20 space-y-3"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Link 
                                to={`/user/${user.id}`}
                                className="font-semibold hover:text-primary transition-colors"
                              >
                                {user.username}
                              </Link>
                              {user.verification_badge && (
                                <VerificationBadgeIcon badge={user.verification_badge} size="sm" />
                              )}
                              <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                                {user.role === 'admin' ? 'Overlord' : 'User'}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                            <p className="text-xs text-muted-foreground">
                              Joined: {new Date(user.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-col xl:flex-row gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" variant="outline" className="w-full xl:w-auto">
                                  <UserCog className="h-4 w-4 mr-2" />
                                  Assign Quadrant
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Assign Quadrant to {user.username}</DialogTitle>
                                  <DialogDescription>
                                    Select a quadrant classification for this user
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div>
                                    <Label>Quadrant</Label>
                                    <Select
                                      onValueChange={(value) => {
                                        (document.getElementById(`quadrant-${user.id}`) as any).dataset.value = value;
                                      }}
                                    >
                                      <SelectTrigger id={`quadrant-${user.id}`}>
                                        <SelectValue placeholder="Select quadrant" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="DDS">Deep Dank Scholar (DDS)</SelectItem>
                                        <SelectItem value="PNS">Pure Normie Strategist (PNS)</SelectItem>
                                        <SelectItem value="CML">Casual Memelord (CML)</SelectItem>
                                        <SelectItem value="MV">Mainstream Voter (MV)</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <Button
                                    onClick={async () => {
                                      const quadrant = (document.getElementById(`quadrant-${user.id}`) as any)?.dataset?.value;
                                      if (quadrant) {
                                        await handleAssignQuadrant(user.id, quadrant);
                                      }
                                    }}
                                    className="w-full"
                                  >
                                    Assign Quadrant
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>

                          <div className="flex flex-col xl:flex-row gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" variant="outline" className="w-full xl:w-auto">
                                  <Award className="h-4 w-4 mr-2" />
                                  Verification Badge
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Assign Verification Badge to {user.username}</DialogTitle>
                                  <DialogDescription>
                                    Select a verification badge color or remove existing badge
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-3">
                                    <Button
                                      variant="outline"
                                      className="h-20 flex-col gap-2"
                                      onClick={() => handleAssignVerificationBadge(user.id, 'green')}
                                    >
                                      <VerificationBadgeIcon badge="green" size="lg" />
                                      <span className="text-xs">{badgeConfig.green.label}</span>
                                    </Button>
                                    <Button
                                      variant="outline"
                                      className="h-20 flex-col gap-2"
                                      onClick={() => handleAssignVerificationBadge(user.id, 'blue')}
                                    >
                                      <VerificationBadgeIcon badge="blue" size="lg" />
                                      <span className="text-xs">{badgeConfig.blue.label}</span>
                                    </Button>
                                    <Button
                                      variant="outline"
                                      className="h-20 flex-col gap-2"
                                      onClick={() => handleAssignVerificationBadge(user.id, 'orange')}
                                    >
                                      <VerificationBadgeIcon badge="orange" size="lg" />
                                      <span className="text-xs">{badgeConfig.orange.label}</span>
                                    </Button>
                                    <Button
                                      variant="outline"
                                      className="h-20 flex-col gap-2"
                                      onClick={() => handleAssignVerificationBadge(user.id, 'red')}
                                    >
                                      <VerificationBadgeIcon badge="red" size="lg" />
                                      <span className="text-xs">{badgeConfig.red.label}</span>
                                    </Button>
                                  </div>
                                  <Button
                                    variant="destructive"
                                    className="w-full"
                                    onClick={() => handleAssignVerificationBadge(user.id, null)}
                                  >
                                    Remove Badge
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>

                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" variant="outline" className="w-full xl:w-auto">
                                  <Send className="h-4 w-4 mr-2" />
                                  Send Notification
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Send Notification to {user.username}</DialogTitle>
                                  <DialogDescription>
                                    Send a direct notification to this user
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div>
                                    <Label>Title</Label>
                                    <Input
                                      id={`notif-title-${user.id}`}
                                      placeholder="Notification title"
                                    />
                                  </div>
                                  <div>
                                    <Label>Message</Label>
                                    <Textarea
                                      id={`notif-message-${user.id}`}
                                      placeholder="Notification message"
                                      rows={3}
                                    />
                                  </div>
                                  <Button
                                    onClick={() => {
                                      const title = (document.getElementById(`notif-title-${user.id}`) as HTMLInputElement)?.value;
                                      const message = (document.getElementById(`notif-message-${user.id}`) as HTMLTextAreaElement)?.value;
                                      if (title && message) {
                                        handleSendNotification(user.id, title, message);
                                      }
                                    }}
                                    className="w-full"
                                  >
                                    Send Notification
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>

                            <Dialog>
                              <DialogTrigger asChild>
                                <Button size="sm" variant="destructive" className="w-full xl:w-auto">
                                  <XCircle className="h-4 w-4 mr-2" />
                                  Remove User
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Remove {user.username}?</DialogTitle>
                                  <DialogDescription>
                                    This action cannot be undone. This will permanently delete the user and all their data.
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="flex gap-2">
                                  <Button
                                    variant="destructive"
                                    onClick={() => handleRemoveUser(user.id)}
                                    className="flex-1"
                                  >
                                    Yes, Remove User
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>
                      </div>
                    ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
              )}
            </Card>
          </TabsContent>

          {/* Posts Moderation */}
          <TabsContent value="posts" className="space-y-4 flex-1 overflow-y-auto">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Post Moderation</CardTitle>
                    <CardDescription>
                      Approve or reject pending posts ({pendingPosts.length} pending)
                    </CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsPostsExpanded(!isPostsExpanded)}
                    className="h-8 w-8"
                  >
                    {isPostsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </div>
              </CardHeader>
              {isPostsExpanded && (
              <CardContent>
                <ScrollArea className="h-[600px]">
                  {pendingPosts.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>No pending posts to moderate</p>
                    </div>
                  ) : (
                    <div className="space-y-4 pb-4">
                      {pendingPosts.map((post) => (
                        <div
                          key={post.id}
                          className="p-4 rounded-lg border border-border bg-secondary/20"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h3 className="font-semibold">{post.title}</h3>
                              <p className="text-sm text-muted-foreground">
                                by {post.profile?.username} •{' '}
                                {new Date(post.created_at).toLocaleString()}
                              </p>
                            </div>
                            <Badge variant="outline">Pending</Badge>
                          </div>
                          <p className="text-sm mb-4 line-clamp-3">{post.content}</p>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleModeratePost(post.id, 'approved')}
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleModeratePost(post.id, 'rejected')}
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
              )}
            </Card>
          </TabsContent>

          {/* Task Assignment */}
          <TabsContent value="tasks" className="space-y-4 flex-1 overflow-y-auto">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Task Management</CardTitle>
                    <CardDescription>Assign tasks to users</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsTasksExpanded(!isTasksExpanded)}
                    className="h-8 w-8"
                  >
                    {isTasksExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </div>
              </CardHeader>
              {isTasksExpanded && (
              <CardContent className="space-y-6">
                <div className="p-4 rounded-lg border border-border bg-secondary/20">
                  <h3 className="font-semibold mb-4">Assign New Task</h3>
                  <div className="space-y-4">
                    <div>
                      <Label>Assign To</Label>
                      <Select value={selectedUser} onValueChange={setSelectedUser}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a user" />
                        </SelectTrigger>
                        <SelectContent>
                          {users.filter(u => u.role === 'user').map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.username}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Task Title</Label>
                      <Input
                        value={taskForm.title}
                        onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                        placeholder="Enter task title"
                      />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <Textarea
                        value={taskForm.description}
                        onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                        placeholder="Enter task description"
                        rows={3}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Priority</Label>
                        <Select
                          value={taskForm.priority}
                          onValueChange={(value) => setTaskForm({ ...taskForm, priority: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Due Date (Optional)</Label>
                        <Input
                          type="date"
                          value={taskForm.dueDate}
                          onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                        />
                      </div>
                    </div>
                    <Button onClick={handleAssignTask} className="w-full">
                      <Plus className="h-4 w-4 mr-2" />
                      Assign Task
                    </Button>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-4">All Tasks ({allTasks.length})</h3>
                  <ScrollArea className="h-[300px]">
                    <div className="space-y-3">
                      {allTasks.map((task) => (
                        <div
                          key={task.id}
                          className="p-3 rounded-lg border border-border bg-secondary/20"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="font-semibold">{task.title}</p>
                              <p className="text-sm text-muted-foreground">
                                Assigned to: {task.assignee?.username}
                              </p>
                              <div className="flex gap-2 mt-2">
                                <Badge variant="outline">{task.status}</Badge>
                                <Badge variant="secondary">{task.priority}</Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </CardContent>
              )}
            </Card>
          </TabsContent>

          {/* Activities Monitor */}
          <TabsContent value="activities" className="space-y-4 flex-1 overflow-y-auto">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Activity Monitor</CardTitle>
                    <CardDescription>Real-time activity feed</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsActivitiesExpanded(!isActivitiesExpanded)}
                    className="h-8 w-8"
                  >
                    {isActivitiesExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </div>
              </CardHeader>
              {isActivitiesExpanded && (
              <CardContent>
                <ScrollArea className="h-[600px]">
                  <div className="space-y-2 pb-4">
                    {recentActivities.map((activity) => (
                      <div
                        key={activity.id}
                        className="p-3 rounded-lg border border-border bg-secondary/20"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <Link 
                              to={`/user/${activity.user_id}`}
                              className="font-medium hover:text-primary transition-colors"
                            >
                              {activity.profile?.username}
                            </Link>
                            <p className="text-sm text-muted-foreground">{activity.description}</p>
                          </div>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {new Date(activity.created_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
              )}
            </Card>
          </TabsContent>

          {/* Admin Control Center */}
          <TabsContent value="control" className="space-y-4 flex-1 overflow-y-auto">
            <Card>
              <CardHeader>
                <CardTitle>Admin Control Center</CardTitle>
                <CardDescription>Execute admin commands and actions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg border border-border bg-secondary/20">
                  <h3 className="font-semibold mb-4">Quick Actions</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <Button
                      variant="outline"
                      onClick={() => loadAllData()}
                    >
                      <Activity className="h-4 w-4 mr-2" />
                      Refresh All Data
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => navigate('/')}
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      View Zenith
                    </Button>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-border bg-secondary/20">
                  <h3 className="font-semibold mb-2">System Information</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Admin User:</span>
                      <span className="font-medium">{profile?.username}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Users:</span>
                      <span className="font-medium">{stats?.total_users}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Posts:</span>
                      <span className="font-medium">{stats?.total_posts}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Tasks:</span>
                      <span className="font-medium">{stats?.total_tasks}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings */}
          <TabsContent value="settings" className="space-y-4 flex-1 overflow-y-auto">
            <Card className="border-primary/20 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-secondary/10">
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Overlord Settings
                </CardTitle>
                <CardDescription>Manage your online status and visibility</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-secondary/20">
                  <div className="space-y-0.5">
                    <Label htmlFor="online-status" className="text-base font-semibold">
                      Online Status
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Show your online status to users on the Zenith page
                    </p>
                  </div>
                  <Switch
                    id="online-status"
                    checked={profile?.is_online || false}
                    onCheckedChange={handleToggleOnlineStatus}
                  />
                </div>

                <div className="p-4 rounded-lg border border-primary/20 bg-primary/5">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    Status Preview
                  </h4>
                  <div className="flex items-center gap-3 p-3 rounded-md bg-background">
                    <div className="relative">
                      <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
                    </div>
                    <span className="text-sm">
                      {profile?.is_online ? 'You appear as Online' : 'You appear as Offline'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Users Detail Dialog */}
      <Dialog open={usersDialogOpen} onOpenChange={setUsersDialogOpen}>
        <DialogContent className="max-w-6xl w-[95vw] h-[90vh] flex flex-col p-0">
          <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4">
            <DialogTitle className="text-xl xl:text-2xl flex items-center gap-2">
              <Users className="h-5 w-5 xl:h-6 xl:w-6 text-blue-500" />
              All Users ({users.length})
            </DialogTitle>
            <DialogDescription>
              Complete list of all registered users with their details
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            <div className="space-y-3">
              {users.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No users found</p>
                </div>
              ) : (
                users.map((user) => (
                  <Card key={user.id} className="border-primary/20 hover:border-primary/40 transition-all">
                    <CardContent className="p-4">
                      <div className="flex flex-col xl:flex-row xl:items-center gap-4">
                        {/* User Info */}
                        <div className="flex items-center gap-3 flex-1">
                          {user.avatar_url ? (
                            <img src={user.avatar_url} alt={user.username} className="w-12 h-12 rounded-full flex-shrink-0" />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                              <span className="text-lg font-bold">{user.username.charAt(0).toUpperCase()}</span>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-base truncate">{user.username}</p>
                              <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="text-xs">
                                {user.role === 'admin' ? 'Admin' : 'User'}
                              </Badge>
                              {user.verification_badge && (
                                <VerificationBadgeIcon badge={user.verification_badge} size="sm" />
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground truncate">{user.email || 'No email'}</p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <Badge variant={user.is_online ? 'default' : 'outline'} className="gap-1 text-xs">
                                <div className={`w-2 h-2 rounded-full ${user.is_online ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground'}`} />
                                {user.is_online ? 'Online' : 'Offline'}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                Joined {new Date(user.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        {/* Actions */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigate(`/user/${user.id}`);
                            setUsersDialogOpen(false);
                          }}
                          className="gap-2 w-full xl:w-auto"
                        >
                          <Eye className="h-4 w-4" />
                          View Profile
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pending Posts Dialog */}
      <Dialog open={postsDialogOpen} onOpenChange={setPostsDialogOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <FileText className="h-6 w-6 text-yellow-500" />
              Pending Posts ({pendingPosts.length})
            </DialogTitle>
            <DialogDescription>
              Review and approve or reject pending posts
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-4">
              {pendingPosts.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pending posts to review</p>
                </div>
              ) : (
                pendingPosts.map((post) => (
                  <Card key={post.id} className="border-yellow-500/30">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          {post.profile?.avatar_url ? (
                            <img src={post.profile.avatar_url} alt={post.profile.username} className="w-10 h-10 rounded-full" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                              {post.profile?.username?.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <CardTitle className="text-base">{post.title}</CardTitle>
                            <CardDescription>
                              by {post.profile?.username} • {new Date(post.created_at).toLocaleDateString()}
                            </CardDescription>
                          </div>
                        </div>
                        <Badge variant="secondary">Pending</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm">{post.content}</p>
                      <div className="flex items-center gap-2 pt-4 border-t">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (post.user_id) {
                              navigate(`/user/${post.user_id}`);
                              setPostsDialogOpen(false);
                            }
                          }}
                          className="gap-2"
                        >
                          <Eye className="h-4 w-4" />
                          View Author
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={async () => {
                            try {
                              if (!profile?.id) return;
                              await postsApi.moderate(post.id, 'approved', profile.id);
                              toast({
                                title: 'Post Approved',
                                description: 'The post has been approved and is now visible'
                              });
                              loadAllData();
                              setPostsDialogOpen(false);
                            } catch (error: any) {
                              toast({
                                title: 'Error',
                                description: error.message,
                                variant: 'destructive'
                              });
                            }
                          }}
                          className="gap-2"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={async () => {
                            try {
                              if (!profile?.id) return;
                              await postsApi.moderate(post.id, 'rejected', profile.id);
                              toast({
                                title: 'Post Rejected',
                                description: 'The post has been rejected'
                              });
                              loadAllData();
                              setPostsDialogOpen(false);
                            } catch (error: any) {
                              toast({
                                title: 'Error',
                                description: error.message,
                                variant: 'destructive'
                              });
                            }
                          }}
                          className="gap-2"
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Tasks Dialog */}
      <Dialog open={tasksDialogOpen} onOpenChange={setTasksDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <ListTodo className="h-6 w-6 text-green-500" />
              Active Tasks ({allTasks.filter(t => t.status === 'pending').length})
            </DialogTitle>
            <DialogDescription>
              Manage and track all active tasks
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-3">
              {allTasks.filter(t => t.status === 'pending').length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <ListTodo className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No active tasks</p>
                </div>
              ) : (
                allTasks.filter(t => t.status === 'pending').map((task) => (
                  <Card key={task.id} className="border-green-500/30">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base">{task.title}</CardTitle>
                          <CardDescription>{task.description}</CardDescription>
                        </div>
                        <Badge 
                          variant={
                            task.priority === 'high' ? 'destructive' :
                            task.priority === 'medium' ? 'default' :
                            'secondary'
                          }
                        >
                          {task.priority}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">
                          Due: {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No deadline'}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            try {
                              await tasksApi.updateStatus(task.id, 'completed');
                              toast({
                                title: 'Task Completed',
                                description: 'The task has been marked as completed'
                              });
                              loadAllData();
                            } catch (error: any) {
                              toast({
                                title: 'Error',
                                description: error.message,
                                variant: 'destructive'
                              });
                            }
                          }}
                          className="gap-2"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Complete
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Activities Dialog */}
      <Dialog open={activitiesDialogOpen} onOpenChange={setActivitiesDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Activity className="h-6 w-6 text-purple-500" />
              Activity Log ({recentActivities.length})
            </DialogTitle>
            <DialogDescription>
              Recent system activities and user actions
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-3">
              {recentActivities.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No recent activities</p>
                </div>
              ) : (
                recentActivities.map((activity, index) => (
                  <Card key={index} className="border-purple-500/30">
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-purple-500/10">
                          <Activity className="h-4 w-4 text-purple-500" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{activity.action}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {activity.details}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(activity.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Online Users Dialog */}
      <Dialog open={onlineUsersDialogOpen} onOpenChange={setOnlineUsersDialogOpen}>
        <DialogContent className="max-w-4xl w-[95vw] h-[90vh] flex flex-col p-0">
          <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4">
            <DialogTitle className="text-xl xl:text-2xl flex items-center gap-2">
              <Zap className="h-5 w-5 xl:h-6 xl:w-6 text-green-500" />
              Online Users ({users.filter(u => u.is_online).length})
            </DialogTitle>
            <DialogDescription>
              Users currently active in the arena
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            <div className="space-y-3">
              {users.filter(u => u.is_online).length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Zap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No users currently online</p>
                </div>
              ) : (
                users.filter(u => u.is_online).map((user) => (
                  <Card key={user.id} className="border-green-500/30 hover:border-green-500/50 transition-all">
                    <CardContent className="p-4">
                      <div className="flex flex-col xl:flex-row xl:items-center gap-4">
                        <div className="flex items-center gap-3 flex-1">
                          {user.avatar_url ? (
                            <img src={user.avatar_url} alt={user.username} className="w-12 h-12 rounded-full border-2 border-green-500 flex-shrink-0" />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center border-2 border-green-500 flex-shrink-0">
                              <span className="text-lg font-bold text-green-500">{user.username.charAt(0).toUpperCase()}</span>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-base truncate">{user.username}</p>
                              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                            </div>
                            <p className="text-sm text-muted-foreground truncate">{user.email || 'No email'}</p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="text-xs">
                                {user.role === 'admin' ? 'Admin' : 'User'}
                              </Badge>
                              {user.verification_badge && (
                                <VerificationBadgeIcon badge={user.verification_badge} size="sm" />
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigate(`/user/${user.id}`);
                            setOnlineUsersDialogOpen(false);
                          }}
                          className="gap-2 w-full xl:w-auto bg-green-500/10 hover:bg-green-500/20 border-green-500/30"
                        >
                          <Eye className="h-4 w-4" />
                          View Profile
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
