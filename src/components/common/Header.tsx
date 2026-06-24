import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '@/db/supabase';
import { profilesApi } from '@/db/api';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { User, LogOut, Settings, Shield, Menu, X, BarChart3 } from 'lucide-react';
import { getAvatarUrl } from '@/lib/defaultAvatars';
import { ThemeToggle } from './ThemeToggle';
import type { Profile } from '@/types';
import routes from '@/routes';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [overlordOnline, setOverlordOnline] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const navigation = routes.filter((route) => route.visible !== false);

  useEffect(() => {
    checkUser();
    checkOverlordStatus();

    // Poll overlord status every 30 seconds
    const interval = setInterval(checkOverlordStatus, 30000);

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const checkOverlordStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('is_online, last_seen')
        .eq('role', 'admin')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (data) {
        const lastSeen = new Date(data.last_seen || 0);
        const now = new Date();
        const diffMinutes = (now.getTime() - lastSeen.getTime()) / 1000 / 60;
        setOverlordOnline(data.is_online && diffMinutes < 5);
      }
    } catch (error) {
      console.error('Error checking overlord status:', error);
    }
  };

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    if (user) {
      loadProfile(user.id);
    }
  };

  const loadProfile = async (userId: string) => {
    try {
      const data = await profilesApi.getById(userId);
      setProfile(data);
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast({
        title: 'Logged out',
        description: 'You have been logged out successfully'
      });
      navigate('/login');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    }
  };

  const getInitials = (username: string) => {
    return username.substring(0, 2).toUpperCase();
  };

  return (
    <header className="glass-strong border-b border-white/10 sticky top-0 z-50 shadow-glow-gold">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-lg">IA</span>
              </div>
              <span className="text-xl font-bold glow-primary hidden sm:inline">
                Ideological Arena
              </span>
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-6">
            {navigation.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  location.pathname === item.path
                    ? 'text-primary bg-primary/10'
                    : 'text-foreground hover:text-primary hover:bg-primary/5'
                }`}
              >
                {item.name}
              </Link>
            ))}

            {user && profile ? (
              <div className="flex items-center gap-2">
                {/* Overlord Status Indicator */}
                <Badge 
                  variant="outline" 
                  className={`text-xs px-2 py-0.5 ${
                    overlordOnline 
                      ? 'bg-green-500/10 text-green-500 border-green-500/30' 
                      : 'bg-gray-500/10 text-gray-500 border-gray-500/30'
                  }`}
                >
                  <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${
                    overlordOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-500'
                  }`} />
                  Overlord {overlordOnline ? 'Online' : 'Offline'}
                </Badge>

                {/* Theme Toggle Button */}
                <ThemeToggle />
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={getAvatarUrl(profile.avatar_url, profile.id)} alt={profile.username} />
                      <AvatarFallback>{getInitials(profile.username)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{profile.username}</p>
                      <p className="text-xs text-muted-foreground capitalize">{profile.role}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/account-stats')}>
                    <BarChart3 className="mr-2 h-4 w-4" />
                    Growth
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/settings')}>
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </DropdownMenuItem>
                  {profile.role === 'admin' && (
                    <DropdownMenuItem onClick={() => navigate('/admin')}>
                      <Shield className="mr-2 h-4 w-4" />
                      Admin Panel
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {/* Theme Toggle for non-logged in users */}
                <ThemeToggle />
                <Button variant="ghost" onClick={() => navigate('/login')}>
                  Sign In
                </Button>
                <Button onClick={() => navigate('/register')}>
                  Sign Up
                </Button>
              </div>
            )}
          </div>

          <div className="md:hidden flex items-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="md:hidden py-3 border-t border-border/60 max-h-[70vh] overflow-y-auto">
            <div className="space-y-1">
            {navigation.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`block px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  location.pathname === item.path
                    ? 'text-primary bg-primary/10 font-semibold'
                    : 'text-foreground hover:text-primary hover:bg-primary/5'
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                {item.name}
              </Link>
            ))}
            </div>
            {user && profile ? (
              <>
                <div className="border-t border-border my-2" />
                {/* Overlord Status in Mobile Menu */}
                <div className="px-3 py-2">
                  <Badge 
                    variant="outline" 
                    className={`text-xs px-2 py-0.5 ${
                      overlordOnline 
                        ? 'bg-green-500/10 text-green-500 border-green-500/30' 
                        : 'bg-gray-500/10 text-gray-500 border-gray-500/30'
                    }`}
                  >
                    <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${
                      overlordOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-500'
                    }`} />
                    Overlord {overlordOnline ? 'Online' : 'Offline'}
                  </Badge>
                </div>
                <Link
                  to="/profile"
                  className="block px-3 py-2 text-base font-medium rounded-md text-foreground hover:text-primary hover:bg-primary/5"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Profile
                </Link>
                <Link
                  to="/account-stats"
                  className="block px-3 py-2 text-base font-medium rounded-md text-foreground hover:text-primary hover:bg-primary/5"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Growth
                </Link>
                <Link
                  to="/settings"
                  className="block px-3 py-2 text-base font-medium rounded-md text-foreground hover:text-primary hover:bg-primary/5"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Settings
                </Link>
                {profile.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="block px-3 py-2 text-base font-medium rounded-md text-foreground hover:text-primary hover:bg-primary/5"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Admin Panel
                  </Link>
                )}
              </>
            ) : (
              <>
                <div className="border-t border-border my-2" />
                <Button
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => {
                    navigate('/login');
                    setIsMenuOpen(false);
                  }}
                >
                  Sign In
                </Button>
                <Button
                  className="w-full"
                  onClick={() => {
                    navigate('/register');
                    setIsMenuOpen(false);
                  }}
                >
                  Sign Up
                </Button>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
