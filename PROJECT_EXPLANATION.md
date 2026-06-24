# Ideological Arena — Complete Project Explanation

## 1. PROJECT OVERVIEW

**Ideological Arena** is a social/ideological engagement platform built as a Single Page Application (SPA). Users take a classification quiz that assigns them to one of four ideological quadrants (DDS, PNS, CML, MV), then engage through posts, comments, likes, media sharing, quizzes, bounties, and admin-controlled features. The app has a dark-themed, modern aesthetic with gradient accents and glassmorphism effects.

**Core Concept:** Users are classified into ideological quadrants → they create and consume content → an "Overlord" (admin) moderates content and manages the platform.

---

## 2. TECH STACK

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 18** | UI framework (functional components + hooks) |
| **TypeScript** | Type safety for all code |
| **Vite** | Build tool and dev server |
| **React Router v7** | Client-side routing (BrowserRouter) |
| **Tailwind CSS v3** | Utility-first CSS styling |
| **shadcn/ui** | Headless UI component primitives (built on Radix UI) |
| **Radix UI** | Accessible UI primitives (dialogs, dropdowns, tabs, etc.) |
| **Lucide React** | Icon library |
| **Recharts / Chart.js** | Data visualization for admin dashboards |
| **React Hook Form + Zod** | Form handling and validation |
| **date-fns** | Date formatting utilities |
| **react-dropzone** | File drag-and-drop uploads |
| **video-react** | Video player component |

### Backend / Infrastructure
| Technology | Purpose |
|------------|---------|
| **Supabase** | Backend-as-a-Service (BaaS) — replaces traditional backend |
| **PostgreSQL** | Primary database (managed by Supabase) |
| **Supabase Auth** | Authentication with username-based login |
| **Supabase Storage** | File storage (avatars, images, video, audio) |
| **Supabase Edge Functions** | Serverless functions (TypeScript/Deno) |
| **Supabase Realtime** | Real-time subscriptions (optional) |
| **Row Level Security (RLS)** | Database-level access control |

### Build & Dev Tools
| Tool | Purpose |
|------|---------|
| **TypeScript 5.9** | Type checking |
| **Biome** | Linting and formatting |
| **ast-grep** | Code scanning |
| **tsgo** | TypeScript compiler for checking |
| **pnpm** | Package manager |

---

## 3. FRONTEND ARCHITECTURE

### Project Structure
```
src/
├── App.tsx              # Root component — Router + AuthProvider + ThemeProvider
├── main.tsx             # Entry point — renders App into DOM
├── routes.tsx           # Route definitions (16 routes total)
├── types/index.ts       # All TypeScript interfaces and type aliases
│
├── pages/               # Page-level components (one per route)
│   ├── auth/
│   │   ├── Login.tsx        # Username/password login
│   │   └── Register.tsx     # Account creation
│   ├── Dashboard.tsx        # "Zenith" — landing page with stats
│   ├── SunNight.tsx         # Social feed — posts, quizzes, media
│   ├── Posts.tsx            # Post listing page
│   ├── Profile.tsx          # Current user's profile
│   ├── UserProfile.tsx      # Other users' profiles
│   ├── Settings.tsx         # User preferences
│   ├── AccountStats.tsx     # User growth/analytics
│   ├── Admin.tsx            # Admin command center (6 tabs)
│   ├── AdminPanel.tsx       # Overlord dashboard
│   ├── UserManagement.tsx   # Admin user management
│   ├── PostModeration.tsx   # Content moderation
│   ├── TaskManagement.tsx   # Task system
│   ├── ActivityControl.tsx  # Activity logs
│   ├── BountyManagement.tsx # Bounty system
│   └── NotFound.tsx         # 404 page
│
├── components/
│   ├── ui/              # shadcn/ui components (60+ components)
│   │   ├── button.tsx, card.tsx, dialog.tsx, input.tsx
│   │   ├── tabs.tsx, table.tsx, toast.tsx, badge.tsx
│   │   ├── dropdown-menu.tsx, select.tsx, switch.tsx
│   │   └── ... (all reusable UI primitives)
│   ├── common/          # Shared app components
│   │   ├── Header.tsx         # Top navigation + user menu + theme toggle + overlord status
│   │   ├── Footer.tsx         # Bottom footer
│   │   ├── PostCard.tsx       # Post display with media/reactions
│   │   ├── QuizCard.tsx       # Quiz display component
│   │   ├── ThemeToggle.tsx    # Light/dark toggle button
│   │   ├── ImageLightbox.tsx  # Full-screen image viewer
│   │   ├── CreateQuizDialog.tsx # Quiz creation modal
│   │   └── PageMeta.tsx       # SEO metadata
│   ├── dashboard/       # Dashboard-specific components
│   │   ├── ClassificationChart.tsx  # Quadrant distribution chart
│   │   ├── ActivityLog.tsx          # Recent activities feed
│   │   ├── BountySection.tsx        # Active bounties
│   │   ├── LiveStatus.tsx           # Online users display
│   │   ├── OverlordDisplay.tsx      # Admin hero section
│   │   └── UserListDialog.tsx       # User list by quadrant
│   ├── profile/         # Profile components
│   │   ├── AvatarUpload.tsx         # Profile picture upload
│   │   ├── UserAvatar.tsx           # Avatar display with status
│   │   └── ClassificationQuiz.tsx   # Ideology quiz form
│   ├── admin/           # Admin components
│   │   └── AnimatedShield.tsx     # Admin badge animation
│   └── sunnight/        # SunNight components
│       └── JEEQuizManagement.tsx  # Quiz management (JEE = Joint Entrance Examination style)
│
├── contexts/            # React Context providers
│   ├── ThemeContext.tsx   # Global light/dark theme state (localStorage)
│   └── PostDataContext.tsx # Post-related shared state
│
├── hooks/               # Custom React hooks
│   ├── use-toast.tsx      # Toast notification system
│   ├── use-mobile.ts      # Mobile viewport detection
│   ├── use-debounce.ts    # Input debouncing
│   ├── use-go-back.ts     # Navigation history
│   ├── use-online-status.ts # Track user's online presence
│   └── use-supabase-upload.ts # File upload helper
│
├── db/                  # Database layer
│   ├── supabase.ts        # Supabase client singleton
│   └── api.ts             # All API functions (20+ modules)
│
├── lib/                 # Utilities and constants
│   ├── utils.ts           # cn() helper (clsx + tailwind-merge)
│   ├── constants/
│   │   ├── quadrants.ts   # Quadrant definitions (DDS, PNS, CML, MV)
│   │   ├── quiz.ts        # Classification quiz questions
│   │   └── retroSongs.ts  # Retro music playlist
│   └── defaultAvatars.ts  # Default avatar URLs
│
└── vite-env.d.ts, svg.d.ts, global.d.ts  # Type declarations
```

### Routing (16 Routes)
| Path | Page | Visibility | Auth Required |
|------|------|------------|---------------|
| `/` | Dashboard (Zenith) | Yes (nav) | Yes |
| `/sunnight` | SunNight (Social Feed) | Yes (nav) | Yes |
| `/profile` | My Profile | No | Yes |
| `/user/:userId` | User Profile | No | Yes |
| `/settings` | Settings | No | Yes |
| `/account-stats` | Growth/Stats | No | Yes |
| `/posts` | All Posts | No | Yes |
| `/admin` | Admin Command Center | No | Admin only |
| `/admin/panel` | Overlord Panel | No | Admin only |
| `/admin/users` | User Management | No | Admin only |
| `/admin/posts` | Post Moderation | No | Admin only |
| `/admin/tasks` | Task Management | No | Admin only |
| `/admin/activities` | Activity Control | No | Admin only |
| `/admin/bounties` | Bounty Management | No | Admin only |
| `/login` | Login | No | Public |
| `/register` | Register | No | Public |

### State Management
- **No Redux/Zustand** — uses React's built-in `useState` and `useContext`
- **ThemeContext** — global theme state (light/dark) with localStorage persistence
- **PostDataContext** — shared post data state
- **miaoda-auth-react** — Authentication state management (AuthProvider, RequireAuth)

---

## 4. BACKEND ARCHITECTURE (Supabase)

### What is Supabase?
Supabase is an open-source Firebase alternative that provides:
- **PostgreSQL database** — relational data with full SQL support
- **Authentication** — username/email/phone + OAuth + magic links
- **Storage** — file upload/download with CDN
- **Edge Functions** — serverless TypeScript functions
- **Realtime** — WebSocket subscriptions for live data
- **Auto-generated APIs** — REST and GraphQL from database tables

### Supabase Client Configuration
```typescript
// src/db/supabase.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### Authentication (Username-Based)
- Users register with a **username** (not email)
- Internally, usernames are converted to emails: `username@miaoda.com`
- This allows Supabase Auth to work while showing usernames to users
- Password requirements: minimum 6 characters
- **Role system:** First registered user automatically becomes `admin`

---

## 5. DATABASE SCHEMA (PostgreSQL)

### ENUM Types
| Type | Values |
|------|--------|
| `user_role` | 'user', 'admin' |
| `quadrant_type` | 'DDS', 'PNS', 'CML', 'MV' |
| `bounty_status` | 'active', 'claimed', 'completed', 'cancelled' |
| `post_status` | 'pending', 'approved', 'rejected' |
| `task_status` | 'pending', 'in_progress', 'completed', 'cancelled' |

### Core Tables (17 total)

#### 1. `profiles` — User profiles
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | References auth.users.id |
| `username` | text (unique) | Display name |
| `email` | text (unique) | User email |
| `role` | user_role | 'user' or 'admin' |
| `avatar_url` | text | Profile picture URL |
| `bio` | text | User biography |
| `verification_badge` | text | 'green', 'blue', 'orange', 'red' or null |
| `status_message` | text | User's status text |
| `status_audio_url` | text | Audio status clip URL |
| `is_online` | boolean | Online status |
| `last_seen` | timestamptz | Last activity timestamp |
| `reputation` | integer | Gamification score |
| `posts_count` | integer | Number of posts |
| `comments_count` | integer | Number of comments |
| `created_at` | timestamptz | Account creation |

#### 2. `user_classifications` — Ideology quiz results
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `user_id` | uuid (FK) | References profiles.id |
| `quadrant` | quadrant_type | 'DDS', 'PNS', 'CML', or 'MV' |
| `score` | integer | Classification score |
| `quiz_data` | jsonb | Full quiz responses |

#### 3. `posts` — Social posts (SunNight feed)
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `user_id` | uuid (FK) | Author |
| `title` | text | Post title |
| `content` | text | Post body |
| `status` | post_status | 'pending', 'approved', 'rejected' |
| `approved_by` | uuid (FK) | Admin who approved |
| `media_type` | text | 'image', 'video', 'audio', 'none' |
| `media_url` | text | Media file URL |
| `thumbnail_url` | text | Video thumbnail |
| `is_pinned` | boolean | Pinned to top |
| `is_featured` | boolean | Featured post |
| `view_count` | integer | View counter |

#### 4. `post_media` — Media attachments (legacy support)
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `post_id` | uuid (FK) | Parent post |
| `media_type` | text | 'image', 'video', 'audio', 'document' |
| `media_url` | text | File URL |
| `file_name` | text | Original filename |
| `file_size` | integer | File size in bytes |
| `mime_type` | text | MIME type |

#### 5. `comments` — Post comments
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `post_id` | uuid (FK) | Parent post |
| `user_id` | uuid (FK) | Author |
| `parent_id` | uuid (FK) | For nested replies |
| `content` | text | Comment text |

#### 6. `post_likes` — Post likes
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `post_id` | uuid (FK) | Liked post |
| `user_id` | uuid (FK) | User who liked |

#### 7. `reposts` — Post reposts/shares
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `post_id` | uuid (FK) | Reposted post |
| `user_id` | uuid (FK) | User who reposted |
| `comment` | text | Optional repost comment |

#### 8. `reactions` — Emoji reactions (like Facebook)
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `post_id` | uuid (FK) | Reacted post |
| `user_id` | uuid (FK) | User who reacted |
| `reaction_type` | text | 'like', 'love', 'laugh', 'wow', 'sad', 'angry' |

#### 9. `bookmarks` — Saved posts
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `post_id` | uuid (FK) | Saved post |
| `user_id` | uuid (FK) | User who saved |

#### 10. `user_follows` — Follow system
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `follower_id` | uuid (FK) | Follower |
| `following_id` | uuid (FK) | Being followed |

#### 11. `activities` — Activity log
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `user_id` | uuid (FK) | Actor |
| `action_type` | text | Action category |
| `description` | text | Human-readable description |
| `metadata` | jsonb | Extra data |

#### 12. `bounties` — Reward tasks
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `title` | text | Bounty title |
| `description` | text | Details |
| `reward` | integer | Points reward |
| `status` | bounty_status | 'active', 'claimed', 'completed', 'cancelled' |
| `created_by` | uuid (FK) | Creator |
| `claimed_by` | uuid (FK) | Claimer |

#### 13. `tasks` — Admin-assigned tasks
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `title` | text | Task title |
| `description` | text | Details |
| `assigned_to` | uuid (FK) | Assignee |
| `assigned_by` | uuid (FK) | Assigner |
| `status` | task_status | 'pending', 'in_progress', 'completed', 'cancelled' |
| `priority` | text | Priority level |
| `due_date` | timestamptz | Deadline |

#### 14. `notifications` — User notifications
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `user_id` | uuid (FK) | Recipient |
| `type` | text | 'like', 'comment', 'mention', 'follow', 'post_approved', 'post_rejected', 'system' |
| `title` | text | Notification title |
| `message` | text | Body text |
| `link` | text | Navigation link |
| `is_read` | boolean | Read status |

#### 15. `announcements` — Admin broadcasts
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `title` | text | Title |
| `content` | text | Body |
| `type` | text | 'info', 'warning', 'success', 'error' |
| `is_active` | boolean | Active status |
| `created_by` | uuid (FK) | Admin |
| `expires_at` | timestamptz | Expiration |

#### 16. `user_badges` — Achievement badges
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `user_id` | uuid (FK) | User |
| `badge_type` | text | 'early_adopter', 'top_contributor', 'verified', 'moderator', 'expert', 'helpful', 'creative', 'consistent' |

#### 17. `quizzes` — Polls and debates
| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Unique ID |
| `created_by` | uuid (FK) | Creator |
| `title` | text | Title |
| `question` | text | Question text |
| `quiz_type` | text | 'poll' or 'debate' |
| `options` | text[] | Poll options |
| `max_words` | integer | Word limit for responses |
| `is_active` | boolean | Active status |

### Indexes
Strategic indexes on frequently queried columns:
- `idx_activities_created_at` — Activity feed sorting
- `idx_notifications_user_id` — User's notifications
- `idx_reactions_post_id` — Post reactions lookup
- `idx_bookmarks_user_id` — User's bookmarks
- `idx_announcements_is_active` — Active announcements filter
- `idx_user_badges_user_id` — User's badges

---

## 6. API LAYER (`src/db/api.ts`)

All database operations are organized into domain-specific API objects:

### `profilesApi`
- `getAll()` — All users with online status calculation
- `getById(id)` — Single user profile
- `getCurrent()` — Current logged-in user
- `getStats(userId)` — User stats (sheeple count, following, posts, classification)
- `update(id, updates)` — Update profile fields
- `updateRole(id, role)` — Promote/demote user
- `uploadAvatar(userId, file)` — Upload to Supabase Storage 'avatars' bucket
- `deleteAvatar(userId)` — Remove avatar
- `updateStatus(userId, message, audio)` — Update status
- `updateOnlineStatus(userId, isOnline)` — Update presence
- `getOverlord()` — Get admin user

### `postsApi`
- `getAll()` — All posts with profiles
- `getApproved(limit)` — Approved posts with counts (likes, comments, reactions)
- `getPending()` — Posts awaiting approval
- `getById(id)` — Single post with all relations
- `getByUserId(userId)` — User's posts
- `create(userId, title, content)` — Create new post
- `update(id, updates)` — Edit post
- `delete(id)` — Delete post
- `approve(id, adminId)` — Approve pending post
- `reject(id)` — Reject post
- `updateMedia(id, mediaType, mediaUrl, thumbnailUrl)` — Attach media

### `commentsApi`
- `create(postId, content, parentId)` — Add comment or reply
- `getByPostId(postId)` — Top-level comments
- `getReplies(commentId)` — Nested replies
- `update(commentId, content)` — Edit comment
- `delete(commentId)` — Remove comment
- `toggleLike(commentId)` — Like/unlike comment

### `likesApi`
- `togglePostLike(postId)` — Like/unlike post
- `getPostLikes(postId)` — Count likes
- `isPostLiked(postId)` — Check if current user liked
- `arePostsLiked(postIds[])` — Batch check likes

### `followsApi`
- `isFollowing(followerId, followingId)` — Check follow status
- `follow(followerId, followingId)` — Follow user
- `unfollow(followerId, followingId)` — Unfollow user
- `getFollowers(userId)` — Users following this user ("Sheeple")
- `getFollowing(userId)` — Users this user follows

### `classificationsApi`
- `getAll()` — All classifications
- `getByUserId(userId)` — User's classification
- `getByQuadrant(quadrant)` — Users in a quadrant
- `create(userId, quadrant, score, quizData)` — Save quiz result
- `update(userId, quadrant, score, quizData)` — Update classification
- `getStats()` — Quadrant distribution counts

### `activitiesApi`
- `getAll(limit)` — Recent activities with profiles
- `getByUserId(userId, limit)` — User's activities
- `create(userId, actionType, description, metadata)` — Log activity

### `bountiesApi`
- `getAll()` — All bounties
- `getActive()` — Active bounties only
- `create(createdBy, title, description, reward)` — Create bounty
- `updateStatus(id, status, claimedBy)` — Update bounty state

### `notificationsApi`
- `getByUserId(userId)` — User's notifications
- `getUnreadCount(userId)` — Unread notification count
- `create(userId, title, message, type)` — Send notification
- `markAsRead(id)` — Mark one as read
- `markAllAsRead(userId)` — Mark all as read
- `delete(id)` — Remove notification

### `quizzesApi`
- `getAll()` — Active quizzes with creators
- `getById(id)` — Single quiz
- `create(quiz)` — Create new quiz
- `delete(id)` — Remove quiz
- `getResponses(quizId)` — All responses
- `submitResponse(response)` — Submit answer
- `hasUserResponded(quizId)` — Check if user answered
- `getStats(quizId)` — Poll results

### `reactionsApi`
- `add(postId, emoji)` — Add reaction
- `remove(postId)` — Remove reaction
- `getByPostId(postId)` — All reactions for post
- `getUserReaction(postId)` — Current user's reaction

### `bookmarksApi`
- `add(postId)` — Save post
- `remove(postId)` — Unsave post
- `getByUser()` — Get user's saved posts

### `announcementsApi`
- `getActive()` — Active announcements
- `create(announcement)` — Create announcement
- `deactivate(id)` — Deactivate announcement

### `badgesApi`
- `getByUser(userId)` — User's badges
- `award(userId, badgeType)` — Award badge

---

## 7. AUTHENTICATION & AUTHORIZATION

### Authentication Flow
1. User enters **username** and **password**
2. Username is converted to email: `username@miaoda.com`
3. Supabase Auth validates credentials
4. JWT token stored in localStorage by Supabase client
5. Auth state managed by `miaoda-auth-react` AuthProvider
6. `RequireAuth` wrapper protects routes — redirects to `/login` if not authenticated

### Authorization (Role-Based)
- **Users** (`role = 'user'`): Can create posts (pending approval), comment, like, follow, take quizzes, edit own profile
- **Admin/Overlord** (`role = 'admin'`): Full platform control — approve/reject posts, manage users, create bounties, assign tasks, send announcements, view analytics
- **First user** automatically becomes admin (trigger in database)

### Row Level Security (RLS)
Every table has RLS policies that enforce access control at the database level:
- **Profiles**: Public can view, users can update own, admins have full access
- **Posts**: Public can view approved, authenticated can create (pending), admins can manage all
- **Notifications**: Private to recipient user only
- **Bookmarks**: Private to owner only
- **Activities**: Publicly readable
- **Bounties**: Publicly readable, creators can update
- **Admin-only tables**: User management, task assignment, announcements — admin role check

---

## 8. STORAGE & MEDIA HANDLING

### Supabase Storage Buckets
| Bucket | Purpose | Access |
|--------|---------|--------|
| `avatars` | Profile pictures | Public |
| `media-images` | Post images | Public |
| `media-video` | Post videos | Public |
| `media-audio` | Post audio | Public |

### Media Upload Flow
1. User selects file in post creation dialog
2. File type detected (image/video/audio)
3. Uploaded to appropriate bucket with unique filename: `{userId}-{timestamp}.{ext}`
4. Public URL generated
5. URL saved to `posts.media_url` with `media_type`
6. Post displayed with inline media player

### Media Display
- **Images**: Rendered with `<img>` with max-height 500px, click opens lightbox
- **Videos**: HTML5 `<video>` element with native controls (play/pause/volume/seek/fullscreen)
- **Audio**: HTML5 `<audio>` element with playback controls in styled container
- **Documents**: File icon with download link

---

## 9. THEME SYSTEM

### Light/Dark Mode
- **ThemeContext** manages global theme state
- Stored in `localStorage` for persistence across sessions
- `dark` class toggled on `document.documentElement`
- CSS variables defined in `index.css` switch between light and dark color schemes
- Toggle button (Moon/Sun icons) available in Header and Dashboard

### CSS Variables (Tailwind + shadcn)
Uses HSL color values with CSS custom properties:
- `--background`, `--foreground` — Base colors
- `--primary`, `--secondary`, `--accent` — Brand colors
- `--card`, `--popover`, `--muted` — Component colors
- `--chart-1` through `--chart-5` — Chart colors
- Quadrant-specific: `--chart-dds`, `--chart-pns`, `--chart-cml`, `--chart-mv`

---

## 10. KEY FEATURES BY PAGE

### Dashboard (Zenith) `/`
- **Classification Chart**: Pie/donut chart showing quadrant distribution
- **Live Status**: Online users count with quadrant breakdown
- **Activity Log**: Recent platform activities feed
- **Bounty Section**: Active bounties list
- **Overlord Display**: Admin profile card with animated shield
- **User List Dialog**: Click quadrant chart to see users in that quadrant
- **Stats Cards**: Total users, posts, online users, recent activity
- **Theme Toggle**: Light/dark mode switch in header

### SunNight (Social Feed) `/sunnight`
- **Post Feed**: Approved posts in card layout with media support
- **Create Post Dialog**: Title + content + media upload (image/video/audio)
- **Pinned Posts**: Admin posts pinned to top with badge
- **Search & Filter**: Search posts by title/content, sort by recent/popular
- **Quizzes Tab**: Polls and debates with response submission
- **JEE Quiz Management**: Admin quiz creation interface
- **Post Interactions**: Like, comment, repost, react with emojis, bookmark
- **Media Playback**: Inline images, videos with controls, audio player
- **Admin Auto-Approve**: Admin posts approved instantly, user posts go to pending

### Profile `/profile`
- **Avatar Upload**: Drag-and-drop profile picture with Supabase Storage
- **User Info**: Username, bio, role badge, verification badge
- **Status**: Text status + audio status
- **Classification Display**: Quadrant assignment with score
- **Stats**: Sheeple count (followers), following count, posts count
- **Activity Timeline**: Recent actions
- **Edit Profile**: Update bio, avatar, status

### Admin `/admin`
- **6 Tabs**: Users, Posts, Tasks, Activities, Control, Settings
- **User Management**: View all users, change roles, ban/unban
- **Post Moderation**: Approve/reject pending posts
- **Task Management**: Create/assign tasks to users
- **Activity Control**: View platform activity logs
- **Verification Badges**: Assign colored badges to users
- **Admin Stats**: Total users, posts, tasks, activities, bounties

### Settings `/settings`
- **Account Settings**: Update username, bio, password
- **Privacy Settings**: Profile visibility, activity visibility
- **Notification Settings**: Enable/disable notifications
- **Theme Settings**: Light/dark mode preference
- **Audio Status**: Record/upload audio status message

---

## 11. SECURITY FEATURES

### Database-Level Security
- **RLS enabled** on ALL tables
- **Admin helper function** `is_admin(uid)` checks role
- Policies use `auth.uid()` for user identification
- No raw SQL injection possible (parameterized queries only)

### Application-Level Security
- **Route guards**: `RequireAuth` blocks unauthenticated users
- **Admin guards**: Admin pages check role before rendering
- **Input validation**: Username regex (`^[a-zA-Z0-9_]+$`), password min length
- **File type validation**: MIME type checking on uploads
- **No secrets in client**: Supabase keys use `.env` (Vite injects at build)

---

## 12. PERFORMANCE CONSIDERATIONS

### Implemented Optimizations
- **Code splitting**: Vite handles lazy loading
- **Image optimization**: max-height constraints, object-fit
- **Polling intervals**: 10s for dashboard data, 30s for overlord status
- **Debounced inputs**: Search queries debounced
- **Pagination**: Posts limited to 50, comments loaded on demand
- **Database indexes**: Strategic indexes on frequently queried columns

### Potential Improvements
- Add React Query/TanStack Query for server state caching
- Implement virtual scrolling for long feeds
- Add service worker for offline support
- Optimize bundle size (code splitting by route)

---

## 13. DEPLOYMENT

### Build Configuration
- **Vite** for development and production builds
- **TypeScript** strict mode enabled
- **Environment variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

### Supabase Configuration
- Database migrations in `supabase/migrations/` (17 migration files)
- Storage buckets configured via Supabase dashboard or CLI
- Edge Functions (if any) in `supabase/functions/`
- RLS policies defined in migrations

---

## 14. QUADRANT SYSTEM (Core Gameplay)

The four ideological quadrants are the foundation of user identity:

| Quadrant | Full Name | Color | Description |
|----------|-----------|-------|-------------|
| **DDS** | Digital Dissent Squad | Red/Orange | Anti-establishment, critical thinkers |
| **PNS** | Progressive Nexus | Green | Forward-looking, reform-oriented |
| **CML** | Classical Liberal | Blue | Traditional liberal values |
| **MV** | Mainstream Vox | Purple | Centrist, majority views |

Users are assigned after taking a classification quiz (20+ questions). The quiz stores responses as JSONB and calculates the dominant quadrant based on weighted answers.

---

## 15. NOTABLE IMPLEMENTATION DETAILS

### Username-Based Auth
The app uses a creative workaround for Supabase Auth (which expects emails):
- User enters: `johndoe`
- System converts to: `johndoe@miaoda.com`
- This email is never shown to users
- All UI displays the original username

### Online Status
- `is_online` is calculated from `last_seen` timestamp
- If `last_seen` within 5 minutes → user is "online"
- `useOnlineStatus` hook updates the database when user navigates

### Admin = Overlord
The app uses "Overlord" as the user-facing term for "Admin":
- Admin badge = "Overlord Shield"
- Admin panel = "Command Center"
- Admin posts = "Divine Messages" with "Pinned" badge

### Show Password Feature
Login and Register pages have Eye/EyeOff toggle buttons inside password input fields using absolute positioning. This allows users to verify their password before submitting.
