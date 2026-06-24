import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { settingsApi } from '@/db/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from '@/contexts/ThemeContext';
import { Loader2, Save, Settings as SettingsIcon, Bell, Lock, Palette, LogOut, User, Monitor, Globe, Shield, Accessibility } from 'lucide-react';
import { AccessibilityControls } from '@/components/dashboard/AccessibilityControls';
import type { UserSettings } from '@/types';

export default function Settings() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      const settingsData = await settingsApi.get(user.id);

      if (settingsData) {
        setSettings(settingsData);
      } else {
        setSettings({
          user_id: user.id,
          theme: 'dark',
          notifications_enabled: true,
          email_notifications: true,
          privacy_profile_public: true,
          privacy_show_activity: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!settings) return;

    setSaving(true);
    try {
      await settingsApi.update(settings.user_id, settings);
      toast({
        title: 'Success',
        description: 'Settings saved successfully'
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast({
        title: 'Logged out',
        description: 'You have been successfully logged out.',
      });
      navigate('/login');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to logout',
        variant: 'destructive',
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

  if (!settings) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 xl:p-8 relative overflow-hidden">
      {/* Enhanced Animated Background with Grid Pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Grid Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'linear-gradient(hsl(var(--primary) / 0.3) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary) / 0.3) 1px, transparent 1px)',
            backgroundSize: '50px 50px'
          }} />
        </div>
        
        {/* Animated Particles */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/2 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute bottom-1/4 left-1/3 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '4s' }} />
        
        {/* Diagonal Lines Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: 'repeating-linear-gradient(45deg, hsl(var(--primary)) 0px, hsl(var(--primary)) 2px, transparent 2px, transparent 10px)',
          }} />
        </div>
        
        {/* Radial Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-radial from-primary/5 via-transparent to-transparent" />
      </div>

      <div className="max-w-5xl mx-auto space-y-8 relative z-10">
        {/* Enhanced Hero Header */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-secondary/10 to-primary/10 blur-3xl animate-pulse-slow" />
          <Card className="relative border-primary/30 shadow-2xl overflow-hidden hover:shadow-primary/30 transition-all duration-500 group">
            {/* Animated Background Layers */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10" />
            <div className="absolute inset-0 bg-gradient-to-tl from-accent/5 via-transparent to-primary/5" />
            <div className="absolute inset-0 animate-shimmer" />
            
            {/* Top Border Glow */}
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent animate-pulse-slow" />
            
            <CardHeader className="relative">
              <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    {/* Multi-layer Glow Effect */}
                    <div className="absolute inset-0 bg-gradient-to-br from-primary to-secondary blur-2xl rounded-full animate-pulse opacity-50" />
                    <div className="absolute inset-0 bg-gradient-to-tl from-accent to-primary blur-xl rounded-full animate-pulse opacity-30" style={{ animationDelay: '1s' }} />
                    <div className="relative bg-gradient-to-br from-primary via-secondary to-accent p-4 rounded-2xl shadow-2xl transform hover:scale-110 hover:rotate-6 transition-all duration-300">
                      <SettingsIcon className="h-8 w-8 text-primary-foreground" />
                    </div>
                  </div>
                  <div>
                    <CardTitle className="text-4xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent animate-gradient">
                      Settings
                    </CardTitle>
                    <CardDescription className="text-base mt-2 flex items-center gap-2">
                      <span className="inline-block w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      Customize your experience and preferences
                    </CardDescription>
                  </div>
                </div>
                <Button 
                  onClick={handleSave} 
                  disabled={saving} 
                  className="w-full xl:w-auto bg-gradient-to-r from-primary via-secondary to-accent hover:opacity-90 transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-primary/50 relative overflow-hidden group"
                  size="lg"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-accent via-primary to-secondary opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <span className="relative flex items-center">
                    {saving ? (
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-5 w-5 mr-2" />
                    )}
                    Save Changes
                  </span>
                </Button>
              </div>
            </CardHeader>
          </Card>
        </div>

        {/* Enhanced Settings Card with Patterns */}
        <Card className="relative overflow-hidden border-primary/30 shadow-2xl hover:shadow-primary/20 transition-all duration-500">
          {/* Background Patterns */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/5" />
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0" style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, hsl(var(--primary)) 1px, transparent 0)',
              backgroundSize: '40px 40px'
            }} />
          </div>
          <div className="absolute inset-0 animate-shimmer" />
          
          <CardContent className="pt-6 relative">
            <Tabs defaultValue="notifications" className="w-full">
              <TabsList className="grid w-full grid-cols-6 gap-1">
                <TabsTrigger value="notifications" className="flex items-center justify-center gap-1">
                  <Bell className="h-4 w-4" />
                  <span className="hidden xl:inline">Notifications</span>
                </TabsTrigger>
                <TabsTrigger value="privacy" className="flex items-center justify-center gap-1">
                  <Lock className="h-4 w-4" />
                  <span className="hidden xl:inline">Privacy</span>
                </TabsTrigger>
                <TabsTrigger value="appearance" className="flex items-center justify-center gap-1">
                  <Palette className="h-4 w-4" />
                  <span className="hidden xl:inline">Appearance</span>
                </TabsTrigger>
                <TabsTrigger value="account" className="flex items-center justify-center gap-1">
                  <User className="h-4 w-4" />
                  <span className="hidden xl:inline">Account</span>
                </TabsTrigger>
                <TabsTrigger value="display" className="flex items-center justify-center gap-1">
                  <Monitor className="h-4 w-4" />
                  <span className="hidden xl:inline">Display</span>
                </TabsTrigger>
                <TabsTrigger value="accessibility" className="flex items-center justify-center gap-1">
                  <Accessibility className="h-4 w-4" />
                  <span className="hidden xl:inline">Accessibility</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="notifications" className="space-y-6 mt-6">
                <div className="space-y-4">
                  <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-6 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 via-secondary/5 to-transparent hover:border-primary/40 transition-all shadow-lg hover:shadow-primary/20">
                    <div className="space-y-1">
                      <Label htmlFor="notifications" className="text-base font-semibold flex items-center gap-2">
                        <Bell className="h-4 w-4 text-primary" />
                        Enable Notifications
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Receive notifications about your activities
                      </p>
                    </div>
                    <Switch
                      id="notifications"
                      checked={settings.notifications_enabled}
                      onCheckedChange={(checked) =>
                        setSettings({ ...settings, notifications_enabled: checked })
                      }
                    />
                  </div>

                  <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-6 rounded-xl border border-secondary/20 bg-gradient-to-br from-secondary/10 via-accent/5 to-transparent hover:border-secondary/40 transition-all shadow-lg hover:shadow-secondary/20">
                    <div className="space-y-1">
                      <Label htmlFor="push-notifications" className="text-base font-semibold flex items-center gap-2">
                        <Bell className="h-4 w-4 text-secondary" />
                        Push Notifications
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Receive push notifications on your device
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        if ('Notification' in window) {
                          const permission = await Notification.requestPermission();
                          if (permission === 'granted') {
                            toast({
                              title: 'Push Notifications Enabled',
                              description: 'You will now receive push notifications'
                            });
                            new Notification('The Ideological Arena', {
                              body: 'Push notifications are now enabled!',
                              icon: '/favicon.ico'
                            });
                          } else {
                            toast({
                              title: 'Permission Denied',
                              description: 'Please enable notifications in your browser settings',
                              variant: 'destructive'
                            });
                          }
                        } else {
                          toast({
                            title: 'Not Supported',
                            description: 'Push notifications are not supported in your browser',
                            variant: 'destructive'
                          });
                        }
                      }}
                    >
                      Enable Push
                    </Button>
                  </div>

                  <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-6 rounded-xl border border-accent/20 bg-gradient-to-br from-accent/10 via-primary/5 to-transparent hover:border-accent/40 transition-all shadow-lg hover:shadow-accent/20">
                    <div className="space-y-1">
                      <Label htmlFor="email-notifications" className="text-base font-semibold flex items-center gap-2">
                        <Bell className="h-4 w-4 text-accent" />
                        Email Notifications
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Receive email notifications for important updates
                      </p>
                    </div>
                    <Switch
                      id="email-notifications"
                      checked={settings.email_notifications}
                      onCheckedChange={(checked) =>
                        setSettings({ ...settings, email_notifications: checked })
                      }
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="privacy" className="space-y-6 mt-6">
                <div className="space-y-4">
                  <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-6 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent hover:border-primary/30 transition-all">
                    <div className="space-y-1">
                      <Label htmlFor="public-profile" className="text-base font-semibold flex items-center gap-2">
                        <Lock className="h-4 w-4 text-primary" />
                        Public Profile
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Make your profile visible to other users
                      </p>
                    </div>
                    <Switch
                      id="public-profile"
                      checked={settings.privacy_profile_public}
                      onCheckedChange={(checked) =>
                        setSettings({ ...settings, privacy_profile_public: checked })
                      }
                    />
                  </div>

                  <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-6 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent hover:border-primary/30 transition-all">
                    <div className="space-y-1">
                      <Label htmlFor="show-activity" className="text-base font-semibold flex items-center gap-2">
                        <Lock className="h-4 w-4 text-primary" />
                        Show Activity
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Display your activities in the public feed
                      </p>
                    </div>
                    <Switch
                      id="show-activity"
                      checked={settings.privacy_show_activity}
                      onCheckedChange={(checked) =>
                        setSettings({ ...settings, privacy_show_activity: checked })
                      }
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="appearance" className="space-y-6 mt-6">
                <div className="space-y-4">
                  <div className="p-6 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                    <Label className="text-base font-semibold flex items-center gap-2 mb-2">
                      <Palette className="h-4 w-4 text-primary" />
                      Theme
                    </Label>
                    <p className="text-sm text-muted-foreground mb-6">
                      Select your preferred theme
                    </p>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                      <Button
                        variant={theme === 'dark' ? 'default' : 'outline'}
                        className="h-24 w-full relative overflow-hidden group"
                        onClick={() => {
                          setTheme('dark');
                          if (settings) setSettings({ ...settings, theme: 'dark' });
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="text-center relative">
                          <div className="font-semibold text-lg">Dark</div>
                          <div className="text-xs text-muted-foreground mt-1">Dark theme</div>
                        </div>
                      </Button>
                      <Button
                        variant={theme === 'light' ? 'default' : 'outline'}
                        className="h-24 w-full relative overflow-hidden group"
                        onClick={() => {
                          setTheme('light');
                          if (settings) setSettings({ ...settings, theme: 'light' });
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="text-center relative">
                          <div className="font-semibold text-lg">Light</div>
                          <div className="text-xs text-muted-foreground mt-1">Light theme</div>
                        </div>
                      </Button>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="account" className="space-y-6 mt-6">
                <div className="space-y-4">
                  <div className="p-6 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                    <Label className="text-base font-semibold flex items-center gap-2 mb-2">
                      <User className="h-4 w-4 text-primary" />
                      Account Security
                    </Label>
                    <p className="text-sm text-muted-foreground mb-6">
                      Manage your account security settings
                    </p>
                    
                    <div className="space-y-4">
                      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-all">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium flex items-center gap-2">
                            <Shield className="h-4 w-4 text-green-500" />
                            Two-Factor Authentication
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Add an extra layer of security to your account
                          </p>
                        </div>
                        <Switch
                          checked={false}
                          disabled
                        />
                      </div>

                      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-all">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium flex items-center gap-2">
                            <Globe className="h-4 w-4 text-blue-500" />
                            Login Alerts
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Get notified of new login attempts
                          </p>
                        </div>
                        <Switch
                          checked={true}
                          disabled
                        />
                      </div>

                      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-all">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium flex items-center gap-2">
                            <Lock className="h-4 w-4 text-yellow-500" />
                            Session Management
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            View and manage active sessions
                          </p>
                        </div>
                        <Button variant="outline" size="sm" disabled>
                          Manage
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="display" className="space-y-6 mt-6">
                <div className="space-y-4">
                  <div className="p-6 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                    <Label className="text-base font-semibold flex items-center gap-2 mb-2">
                      <Monitor className="h-4 w-4 text-primary" />
                      Display Preferences
                    </Label>
                    <p className="text-sm text-muted-foreground mb-6">
                      Customize how content is displayed
                    </p>
                    
                    <div className="space-y-4">
                      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-all">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium">
                            Compact Mode
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Show more content in less space
                          </p>
                        </div>
                        <Switch
                          checked={false}
                          disabled
                        />
                      </div>

                      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-all">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium">
                            Animations
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Enable smooth animations and transitions
                          </p>
                        </div>
                        <Switch
                          checked={true}
                          disabled
                        />
                      </div>

                      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-all">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium">
                            High Contrast
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Increase contrast for better visibility
                          </p>
                        </div>
                        <Switch
                          checked={false}
                          disabled
                        />
                      </div>

                      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 p-4 rounded-lg border border-border bg-card hover:border-primary/30 transition-all">
                        <div className="space-y-1">
                          <Label className="text-sm font-medium">
                            Reduced Motion
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            Minimize animations for accessibility
                          </p>
                        </div>
                        <Switch
                          checked={false}
                          disabled
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="accessibility" className="space-y-6 mt-6">
                <div className="space-y-4">
                  <div className="p-6 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
                    <Label className="text-base font-semibold flex items-center gap-2 mb-2">
                      <Accessibility className="h-4 w-4 text-primary" />
                      Accessibility Settings
                    </Label>
                    <p className="text-sm text-muted-foreground mb-6">
                      Adjust text size, contrast, and motion preferences
                    </p>
                    <AccessibilityControls />
                  </div>
                </div>
              </TabsContent>

            </Tabs>
          </CardContent>
        </Card>

        {/* Logout Section */}
        <Card className="relative overflow-hidden border-destructive/30 hover:border-destructive/50 transition-all shadow-xl">
          <div className="absolute inset-0 bg-gradient-to-br from-destructive/5 to-transparent" />
          <CardHeader className="relative">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-destructive/10">
                <LogOut className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <CardTitle className="text-destructive text-xl">
                  Account Actions
                </CardTitle>
                <CardDescription>
                  Sign out of your account
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="relative">
            <Button 
              variant="destructive" 
              onClick={handleLogout}
              className="w-full h-12 text-base font-semibold"
              size="lg"
            >
              <LogOut className="mr-2 h-5 w-5" />
              Logout
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
