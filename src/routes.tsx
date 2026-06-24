import Dashboard from './pages/Dashboard';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/Profile';
import UserProfile from './pages/UserProfile';
import Settings from './pages/Settings';
import Admin from './pages/Admin';
import AdminPanel from './pages/AdminPanel';
import Posts from './pages/Posts';
import SunNight from './pages/SunNight';
import AccountStats from './pages/AccountStats';
import UserManagement from './pages/UserManagement';
import PostModeration from './pages/PostModeration';
import TaskManagement from './pages/TaskManagement';
import ActivityControl from './pages/ActivityControl';
import BountyManagement from './pages/BountyManagement';
import type { ReactNode } from 'react';

interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: 'Zenith',
    path: '/',
    element: <Dashboard />,
    visible: true
  },
  {
    name: 'SunNight',
    path: '/sunnight',
    element: <SunNight />,
    visible: true
  },
  {
    name: 'Posts',
    path: '/posts',
    element: <Posts />,
    visible: false
  },
  {
    name: 'Profile',
    path: '/profile',
    element: <Profile />,
    visible: false
  },
  {
    name: 'User Profile',
    path: '/user/:userId',
    element: <UserProfile />,
    visible: false
  },
  {
    name: 'Growth',
    path: '/account-stats',
    element: <AccountStats />,
    visible: false
  },
  {
    name: 'Settings',
    path: '/settings',
    element: <Settings />,
    visible: false
  },
  {
    name: 'Admin',
    path: '/admin',
    element: <Admin />,
    visible: false
  },
  {
    name: 'Overlord Panel',
    path: '/admin/panel',
    element: <AdminPanel />,
    visible: false
  },
  {
    name: 'User Management',
    path: '/admin/users',
    element: <UserManagement />,
    visible: false
  },
  {
    name: 'Post Moderation',
    path: '/admin/posts',
    element: <PostModeration />,
    visible: false
  },
  {
    name: 'Task Management',
    path: '/admin/tasks',
    element: <TaskManagement />,
    visible: false
  },
  {
    name: 'Activity Control',
    path: '/admin/activities',
    element: <ActivityControl />,
    visible: false
  },
  {
    name: 'Bounty Management',
    path: '/admin/bounties',
    element: <BountyManagement />,
    visible: false
  },
  {
    name: 'Login',
    path: '/login',
    element: <Login />,
    visible: false
  },
  {
    name: 'Register',
    path: '/register',
    element: <Register />,
    visible: false
  }
];

export default routes;
