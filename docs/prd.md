# Requirements Document - Dashboard Enhancement (10 Advanced Features Integration) + 12 Modifications (Updated 2026-06-24)

## 1. Modification Overview

### 1.1 Modification Scope
This document describes the integration of 10 advanced dashboard attributes into the existing Zenith (Dashboard) page of the IDEOLOGICAL ARENAA web application, plus 12 modifications (Modifications 1-6 from previous version, plus 6 new modifications 7-12 added on 2026-06-24). All other features and pages remain unchanged.

### 1.2 Technical Context
- Existing tech stack: React 18, TypeScript, Tailwind CSS, shadcn/ui, Supabase, React Router, lucide-react icons, Sonner toasts, Recharts
- Target page: Dashboard.tsx (Zenith page)
- Integration approach: Add new features as modular components within existing dashboard layout
- Existing multimedia infrastructure: MediaUploader component, post_media table

### 1.3 Modifications Summary
1. Mobile/PC Layout Fixes: Responsive sidebar and panel accessibility
2. Light Theme Improvements: Enhanced contrast and visibility
3. Video on Zenith Dashboard: Replace hero image with iaaaa.mp4 video player
4. Splash/Intro Video on Login: Show iaa.mp4 video after login
5. Real-Time Chat Feature: Global and peer-to-peer chat with notifications
6. Enhanced Multimedia Post Feed: Drag-and-drop upload, progress tracking, MIME validation, image compression, improved display (Updated 2026-06-24)
7. Glassmorphism UI Redesign: Frosted glass design language across entire app (New 2026-06-24)
8. Dark Elegance Color Palette: Deep midnight blue background with champagne gold and electric cyan accents (New 2026-06-24)
9. Typography & Motion: Inter/Plus Jakarta Sans font with fluid micro-interactions (New 2026-06-24)
10. Admin Chat Controls: Mute users and assign mod roles in live chat (New 2026-06-24)
11. Admin Comment & Post Management: Delete any comment and remove rejected posts (New 2026-06-24)
12. Dashboard Video Updates: Play video once with audio from tthe.mpeg, remove splash video (New 2026-06-24)

---

## 2. New Features - Page Structure and Functionality

### 2.1 Dashboard Layout Enhancement

The Zenith page layout is enhanced with the following new elements:

```
Zenith Page Layout (Enhanced)
├── Top Bar
│   ├── Hamburger Menu Button (Mobile only)
│   ├── Omni-Search Bar (Feature 10)
│   ├── Performance Analytics Panel (Feature 3)
│   └── Chat Button (Modification 5)
├── Left Sidebar (Collapsible on Mobile)
│   ├── Advanced Filtering Panel (Feature 2 - collapsible)
│   ├── Activity Feed & Audit Log (Feature 6)
│   ├── Integrated API Documentation (Feature 8)
│   ├── Accessibility Controls (Feature 9)
│   └── Omni-Search Results (Feature 10)
├── Main Content Area
│   ├── Hero Video Player (Modification 3 - iaaaa.mp4 with tthe.mpeg audio, plays once)
│   ├── Customizable Dashboard Widgets (Feature 7)
│   │   ├── Classification Chart Widget
│   │   ├── Activity Log Widget
│   │   ├── Bounty Section Widget
│   │   ├── Live Status Widget
│   │   └── Performance Analytics Widget
│   ├── Enhanced Multimedia Post Feed (Modification 6 - Updated)
│   └── Optimized Skeleton Loader Table (Feature 4)
└── Bottom Right
    └── Multi-Step Data Entry Wizard (Feature 1 - floating button/panel)
```

### 2.2 Feature 1: Multi-Step Data Entry Wizard

**Location:** Floating button in bottom-right corner of dashboard, expands to modal panel

**Functionality:**
- Floating action button (FAB) with plus icon, fixed position bottom-right (24px from edges)
- Click FAB opens multi-step wizard modal with 3 steps:
  + Step 1: Contact Info - fields for email, phone number
  + Step 2: Demographics - fields for age, location, quadrant preference
  + Step 3: Final Review - summary of entered data with edit buttons
- Step indicator at top of modal showing current step (1/3, 2/3, 3/3) with progress bar
- Navigation buttons: Next (Step 1-2), Back (Step 2-3), Submit (Step 3)
- Field validation: Required fields marked with asterisk, inline error messages on blur
- Progressive disclosure: Only current step fields visible, previous steps collapsed
- Submit action: Send data to Supabase profiles table, show success toast, close modal
- Cancel button: Close modal without saving, show confirmation if data entered

### 2.3 Feature 2: Advanced Filtering

**Location:** Collapsible panel in left sidebar, below main navigation items

**Functionality:**
- Collapsible section with header Filters and chevron icon (expand/collapse)
- Filter options when expanded:
  + Quadrant Type: Multi-select checkboxes (Quadrant 1, Quadrant 2, Quadrant 3, Quadrant 4)
  + Date Range: Date picker with preset options (Today, Last 7 days, Last 30 days, Custom range)
  + User Role: Dropdown (All, Admin, User, Moderator)
  + Status: Radio buttons (All, Active, Inactive, Pending)
- Apply Filters button: Apply selected filters to main data table, update table rows
- Reset Filters button: Clear all filters, restore default view
- Filter state persisted in URL query parameters for shareable filtered views
- Active filter count badge displayed on Filters header when filters applied

### 2.4 Feature 3: Performance Analytics

**Location:** Top center of dashboard, below search bar, above main content

**Functionality:**
- Chart panel displaying technical health metrics:
  + API Latency: Line chart showing average API response time over last 24 hours (data points every hour)
  + Response Times: Area chart showing min/max/avg response times for key endpoints
  + Uptime Stats: Percentage uptime display with status indicator (green >99%, yellow 95-99%, red <95%)
- Time range selector: Dropdown to switch between Last 24 hours, Last 7 days, Last 30 days
- Chart interactions: Hover over data points to see exact values and timestamps
- Data source: Fetch from Supabase analytics table or external monitoring service API
- Refresh button: Manually refresh chart data
- Chart library: Recharts (already in project)

### 2.5 Feature 4: Optimized Skeleton Loader Table

**Location:** Center of main content area, primary data display

**Functionality:**
- Data table displaying user information:
  + Columns: Username, Quadrant, Role, Status, Actions
  + Rows: User data fetched from Supabase profiles table
- Skeleton loader animation during data fetch:
  + Display 10 skeleton rows with pulsing gray rectangles matching column widths
  + Skeleton rows replace actual data rows until fetch completes
  + Animation duration: 1.5s pulse cycle
- Table features:
  + Sortable columns: Click column header to sort ascending/descending
  + Pagination: 20 rows per page with page navigation controls
  + Row actions: View profile, Edit user, Delete user (admin only)
- Loading state: Show skeleton on initial load and when filters applied
- Empty state: Display No users found message when no data matches filters

### 2.6 Feature 5: Optimistic UI Success Notifications

**Location:** Toast notifications appear in top-right corner of viewport

**Functionality:**
- Instant feedback system using Sonner toast library (already in project)
- Trigger scenarios:
  + User action: Like post, Follow user, Submit form, Delete item
  + Immediate toast: Show success toast before server confirmation (optimistic UI)
  + Server response: Update toast to confirmed success or revert to error if server fails
- Toast types:
  + Success: Green checkmark icon, message Action completed successfully
  + Error: Red X icon, message Action failed. Please try again
  + Loading: Spinner icon, message Processing...
- Toast behavior:
  + Auto-dismiss after 3 seconds for success toasts
  + Manual dismiss for error toasts (X button)
  + Stack multiple toasts vertically if multiple actions triggered
- Optimistic update: Update UI immediately (e.g., increment like count) before server confirms
- Rollback: Revert UI change if server returns error

### 2.7 Feature 6: Activity Feed & Audit Log

**Location:** Left sidebar panel, collapsible section below Filters

**Functionality:**
- Collapsible section with header Activity Feed and chevron icon
- Real-time activity feed when expanded:
  + Display recent user actions and system events (last 50 entries)
  + Entry format: [Timestamp] [Actor] [Action] [Target]
  + Example: 2026-06-24 07:15 Admin Vipul approved post Post #1234
- Activity types:
  + User actions: Post created, Comment added, User followed, Profile updated
  + System events: User registered, Post flagged, Badge assigned, Quiz completed
  + Admin actions: User banned, Post deleted, Quadrant changed
- Entry styling:
  + User actions: Blue icon
  + System events: Gray icon
  + Admin actions: Red icon
- Auto-refresh: Fetch new activities every 30 seconds via Supabase real-time subscription
- Scroll behavior: Infinite scroll to load older activities (load 50 more on scroll to bottom)
- Filter toggle: Show All / Show Admin Actions Only

### 2.8 Feature 7: Customizable Dashboard Layout

**Location:** Main content area, affects widget arrangement

**Functionality:**
- Dashboard widgets (cards) that can be reordered and toggled:
  + Classification Chart Widget: Pie chart showing user distribution across quadrants
  + Activity Log Widget: Recent activity feed (duplicate of sidebar feed for main view)
  + Bounty Section Widget: Active bounties list
  + Live Status Widget: Online users count and status
  + Performance Analytics Widget: Duplicate of top analytics panel for main view
- Customization controls:
  + Customize Layout button in dashboard header
  + Click button enters edit mode: Widgets show drag handles and toggle switches
  + Drag and drop: Reorder widgets by dragging drag handle
  + Toggle visibility: Click eye icon to show/hide widget
  + Save Layout button: Save current layout to localStorage
  + Reset to Default button: Restore original layout
- Layout persistence:
  + Save widget order and visibility to localStorage key dashboard_layout
  + Load saved layout on dashboard mount
  + Per-user layout: Store layout in Supabase user_preferences table for cross-device sync
- Responsive behavior: Widget grid adjusts to screen size (1 column mobile, 2 columns tablet, 3 columns desktop)

### 2.9 Feature 8: Integrated API Documentation

**Location:** Left sidebar panel, collapsible section below Activity Feed

**Functionality:**
- Collapsible section with header API Docs and chevron icon
- Tabbed interface when expanded:
  + Tabs: Profiles, Posts, Auth, Storage
  + Each tab displays API endpoints for that module
- Endpoint display format:
  + Method badge: GET/POST/PUT/DELETE with color coding (GET blue, POST green, PUT yellow, DELETE red)
  + Endpoint path: /api/profiles/:id
  + Description: Fetch user profile by ID
  + Example request: Code snippet with sample request
  + Example response: Code snippet with sample response JSON
- Endpoint list:
  + Profiles: GET /api/profiles/:id, PUT /api/profiles/:id, DELETE /api/profiles/:id
  + Posts: GET /api/posts, POST /api/posts, DELETE /api/posts/:id
  + Auth: POST /api/auth/login, POST /api/auth/register, POST /api/auth/logout
  + Storage: POST /api/storage/upload, GET /api/storage/:fileId
- Copy button: Click to copy endpoint path or example code to clipboard
- Search within docs: Search bar at top of panel to filter endpoints by keyword

### 2.10 Feature 9: Accessibility Controls

**Location:** Left sidebar panel, collapsible section below API Docs

**Functionality:**
- Collapsible section with header Accessibility and chevron icon
- Accessibility settings when expanded:
  + Text Size: Radio buttons (Small, Medium, Large)
    - Small: Base font size 14px
    - Medium: Base font size 16px (default)
    - Large: Base font size 18px
    - Apply to document root: document.documentElement.style.fontSize
  + High Contrast Mode: Toggle switch
    - Enabled: Apply high-contrast CSS class to body (increased color contrast ratios, WCAG AAA compliant)
    - Disabled: Remove high-contrast class
  + Keyboard Navigation Hints: Toggle switch
    - Enabled: Show focus outlines on all interactive elements, display keyboard shortcut tooltips
    - Disabled: Hide focus outlines (except for keyboard users)
  + Reduce Motion: Toggle switch
    - Enabled: Disable animations and transitions (prefers-reduced-motion CSS media query)
    - Disabled: Enable animations
- Settings persistence:
  + Save settings to localStorage key accessibility_settings
  + Load saved settings on app mount
  + Apply settings immediately on change
- Reset button: Restore default accessibility settings

### 2.11 Feature 10: Omni-Search & Discovery Bar

**Location:** Top bar of dashboard, full-width search input

**Functionality:**
- Global search bar:
  + Input field with search icon and placeholder Search users, posts, API docs...
  + Search triggers on input change (debounced 300ms)
  + Search scope: Users (profiles table), Posts (posts table), API Docs (static endpoint list)
- Search results dropdown:
  + Appears below search bar when results available
  + Categorized results:
    - Users section: Display matching usernames with profile pictures and quadrant badges (max 5 results)
    - Posts section: Display matching post titles/content with author and timestamp (max 5 results)
    - API Docs section: Display matching endpoint paths with method badges (max 5 results)
  + Click result: Navigate to user profile, post detail, or scroll to API doc section
  + Keyboard navigation: Arrow keys to navigate results, Enter to select, Escape to close
- Search algorithm:
  + Users: Match username, email (case-insensitive, partial match)
  + Posts: Match post content, hashtags (case-insensitive, partial match)
  + API Docs: Match endpoint path, description (case-insensitive, partial match)
- No results state: Display No results found for [query] message
- Recent searches: Show last 5 searches below search bar when input focused (stored in localStorage)
- Clear search: X button to clear input and close dropdown

### 2.12 Modification 1: Mobile/PC Layout Fixes

**Location:** Entire dashboard layout, affects sidebar and all panels

**Functionality:**
- Mobile layout (viewport width <768px):
  + Hamburger menu button in top-left corner of top bar
  + Click hamburger button opens left sidebar as overlay panel (slides in from left)
  + Sidebar overlay covers main content, click outside sidebar or close button to dismiss
  + All sidebar panels (Filters, Activity Feed, API Docs, Accessibility) accessible within mobile sidebar
  + Activity Feed panel: Fixed height with internal scroll, prevents overflow/overwriting main content
- Desktop layout (viewport width >=768px):
  + Left sidebar always visible, fixed width 280px
  + Sidebar panels collapsible independently
  + Activity Feed panel: Max height 400px with internal scroll, prevents overflow
- Responsive adjustments:
  + Top bar: Stack search bar and analytics panel vertically on mobile
  + Main content widgets: 1 column on mobile, 2 columns on tablet, 3 columns on desktop
  + Data table: Horizontal scroll on mobile if columns exceed viewport width

### 2.13 Modification 2: Light Theme Improvements

**Location:** Entire application, affects all UI elements

**Functionality:**
- Light theme color palette enhancements:
  + Background: Pure white (#FFFFFF) instead of light gray
  + Text: Dark gray (#1A1A1A) for primary text, medium gray (#4A4A4A) for secondary text
  + Quadrant colors (light theme):
    - Quadrant 1: Bright blue (#0066FF) with white text
    - Quadrant 2: Bright green (#00CC66) with white text
    - Quadrant 3: Bright orange (#FF6600) with white text
    - Quadrant 4: Bright purple (#9933FF) with white text
  + Chart colors: High-contrast color palette for Recharts (bright primary colors)
  + Coordinate display: Dark text on light background with border for visibility
  + Button colors: Bright primary colors with sufficient contrast (WCAG AA minimum)
  + Input fields: White background with dark border (#CCCCCC)
  + Cards/panels: Light gray background (#F5F5F5) with dark border
- Contrast requirements:
  + All text must meet WCAG AA contrast ratio (4.5:1 for normal text, 3:1 for large text)
  + Interactive elements must have visible focus indicators in light theme
  + Chart data points and lines must be clearly distinguishable

### 2.14 Modification 3: Video on Zenith Dashboard

**Location:** Top of main content area, replaces static hero image

**Functionality:**
- Video player component:
  + Video file: iaaaa.mp4 (uploaded to tasks folder)
  + Audio file: tthe.mpeg (uploaded to tasks folder)
  + Video player displays at top of dashboard main content area
  + Player controls: Play/pause button, volume control, fullscreen button
  + Autoplay: Video autoplays on dashboard load (with audio from tthe.mpeg)
  + Loop: Video plays ONCE only (no loop)
  + After video completion: Display original poster/thumbnail image
  + Responsive sizing: Video scales to fit container width, maintains aspect ratio
  + Fallback: If video fails to load, display placeholder image with error message

### 2.15 Modification 4: Splash/Intro Video on Login (REMOVED)

**Status:** This feature has been completely removed as of 2026-06-24.

**Previous Functionality (No Longer Implemented):**
- Splash video modal showing iaa.mp4 after login
- Full-screen video player with skip button
- One-time display using localStorage flag

**Current State:**
- No splash video shown after login
- Dashboard loads immediately after successful login
- All related code and localStorage flags removed

### 2.16 Modification 5: Real-Time Chat Feature

**Location:** Persistent chat button in top bar, chat panel slides in from right

**Functionality:**
- Chat button:
  + Icon button in top bar (message bubble icon)
  + Badge showing unread message count (red badge with number)
  + Click button opens chat panel (slides in from right side)
- Chat panel:
  + Slide-in panel, width 360px on desktop, full-width on mobile
  + Two tabs: Global Chat and Direct Messages
  + Global Chat tab:
    - Chat room for all users and admins
    - Message list showing recent messages (last 100 messages)
    - Message format: [Avatar] [Username] [Message text] [Timestamp]
    - Message input field at bottom with send button
    - Real-time updates: New messages appear instantly via Supabase real-time subscription
  + Direct Messages tab:
    - List of recent conversations (peer-to-peer chats)
    - Click conversation to open chat thread
    - Chat thread displays messages between current user and selected user
    - Message input field at bottom with send button
    - Start new conversation: Search users, click user to start chat
  + Online status indicators:
    - Green dot next to username if user online
    - Gray dot if user offline
    - Online status updated via Supabase presence feature
- Real-time notifications:
  + New message toast notification (in-app) when chat panel closed
  + Toast shows sender name and message preview
  + Click toast opens chat panel to relevant conversation
  + Unread message badge count updates in real-time
- Message persistence:
  + All messages stored in Supabase messages table
  + Columns: id, sender_id, receiver_id (null for global chat), message_text, timestamp, read_status
  + Message history loaded on chat panel open (last 100 messages per conversation)

### 2.17 Modification 6: Enhanced Multimedia Post Feed (Updated 2026-06-24)

**Location:** Main content area, existing post feed enhanced with multimedia support

**Functionality:**

#### 2.17.1 CreatePost Component (Standalone)
- Extracted from Posts.tsx dialog into standalone CreatePost.tsx component
- Used on both Posts page and SunNight page
- Component structure:
  + Text input field (textarea for post content)
  + Drag-and-drop zone for file upload
  + Icon buttons for image/video/document upload
  + File preview area with remove buttons
  + Upload progress indicators
  + Submit button

#### 2.17.2 Enhanced Upload UI
- Drag-and-drop zone:
  + Prominent drop area with dashed border and upload icon
  + Text prompt: Drag files here or click to browse
  + Drag-over state: Highlight border and background color change
  + Drop action: Trigger file selection and validation
- Icon buttons:
  + Image button: Opens file picker for JPEG/PNG/WebP files
  + Video button: Opens file picker for MP4/WebM files
  + Document button: Opens file picker for PDF/DOCX/TXT files
- File preview area:
  + Images: Thumbnail grid with remove button (X) on each thumbnail
  + Videos: Video thumbnail with play icon and remove button
  + Documents: File name, file type icon, file size, remove button
  + Preview layout: Horizontal scrollable list below text input

#### 2.17.3 Progress Tracking
- Upload progress bar per file:
  + Display percentage (0-100%) during upload
  + Progress bar color: Blue for in-progress, green for completed
  + Progress indicator replaces file preview during upload
  + Multiple files: Show individual progress bar for each file
- Progress implementation:
  + Use XHR progress events or Supabase Storage upload with progress callback
  + Update progress bar in real-time as upload proceeds

#### 2.17.4 Expanded File Support
- Supported file types:
  + Images: JPEG, PNG, WebP (max 5MB per file, up to 5 images per post)
  + Videos: MP4, WebM (max 50MB per file, 1 video per post)
  + Documents: PDF, DOCX, TXT (max 10MB for PDF/DOCX, max 2MB for TXT, up to 3 documents per post)
- File validation:
  + Check file type and size before upload
  + Reject files exceeding size limits with error toast
  + Reject unsupported file types with error toast

#### 2.17.5 Backend MIME Validation Edge Function
- Supabase Edge Function: validate-media-upload
- Function input:
  + File bytes (first 16 bytes for magic number check)
  + Declared file type (from file extension)
- Function logic:
  + Extract magic bytes from file header
  + Validate true MIME type from magic bytes
  + Compare true MIME type with declared file type
  + Reject if mismatch or disallowed type
  + Return signed upload URL if valid
- Function output:
  + Success: {valid: true, uploadUrl: 'https://...'}
  + Failure: {valid: false, error: 'MIME type mismatch' or 'Disallowed file type'}
- Client-side integration:
  + Before upload, send first 16 bytes to Edge Function
  + If valid, proceed with upload using signed URL
  + If invalid, show error toast and reject file

#### 2.17.6 Image Compression
- Compression trigger: Images >1MB
- Compression method:
  + Client-side compression using Canvas API
  + Convert image to WebP format at 80% quality
  + Resize if dimensions exceed 1920x1080 (maintain aspect ratio)
- Compression workflow:
  + Load image into Canvas element
  + Draw image on canvas with target dimensions
  + Export canvas as WebP blob at 80% quality
  + Replace original file with compressed blob
  + Proceed with upload

#### 2.17.7 Better PostCard Media Display
- Multiple images display:
  + 1 image: Full width display
  + 2 images: Side-by-side grid (50% width each)
  + 3 images: Masonry grid (1 large + 2 small)
  + 4+ images: 2x2 grid with overflow count badge (e.g., +3 more)
  + Click image: Open lightbox view with full-size image
- Video display:
  + Auto-generated thumbnail with play button overlay
  + Thumbnail displays first frame of video
  + Click play button: Play video inline in post card
  + Video player controls: Play/pause, volume, fullscreen
- Document display:
  + File type icon:
    - PDF: Red icon
    - DOCX: Blue icon
    - TXT: Gray icon
  + File name and file size displayed next to icon
  + Download button: Click to download file from Supabase storage

#### 2.17.8 Post Data Structure
- Supabase post_media table (existing):
  + Columns: id, post_id, media_type, media_url, thumbnail_url, file_name, file_size, created_at
  + media_type values: image, video, document
  + thumbnail_url: Used for video thumbnails
- Post creation workflow:
  + Upload files to Supabase storage bucket posts_media
  + Generate unique file names (user_id + timestamp + original_filename)
  + Insert records into post_media table with file URLs
  + Create post record in posts table with reference to media records

### 2.18 Modification 7: Glassmorphism UI Redesign (New 2026-06-24)

**Location:** Entire application, affects all UI components

**Functionality:**
- Frosted glass design language:
  + Feed cards: Semi-transparent background (bg-white/5 to bg-white/10)
  + Navigation bar: Semi-transparent background with backdrop-filter blur
  + Input fields: Semi-transparent background with backdrop-filter blur
  + Modals and panels: Semi-transparent background with backdrop-filter blur
  + Sidebar panels: Semi-transparent background with backdrop-filter blur
- Visual styling:
  + Backdrop-filter: blur(12px) on all glassmorphic elements
  + Border: 1px solid rgba(255, 255, 255, 0.1) (translucent white border)
  + Padding: Generous padding on all cards and panels (16px-24px)
  + Whitespace: Increased spacing between elements for breathing room
- Component-specific styling:
  + Post cards: bg-white/8 with backdrop-blur-md and border-white/10
  + Navigation bar: bg-white/5 with backdrop-blur-lg and border-b border-white/10
  + Input fields: bg-white/5 with backdrop-blur-sm and border-white/10
  + Buttons: bg-white/10 with backdrop-blur-sm and border-white/20
  + Sidebar: bg-white/5 with backdrop-blur-xl and border-r border-white/10

### 2.19 Modification 8: Dark Elegance Color Palette (New 2026-06-24)

**Location:** Entire application, affects all color variables and styling

**Functionality:**
- Color palette definition:
  + Primary Background: Deep Midnight Blue (#0B132B to #1C2541)
  + Primary Accent: Champagne Gold (#F4D06F) for buttons, active states, key metrics
  + Secondary Accent: Electric Cyan (#48CAE4) for highlights
  + Primary Text: Off-White (#F8FAFC) for headings
  + Secondary Text: Silver-Gray (#94A3B8) for body text and timestamps
- CSS variables update (index.css):
  + --background: #0B132B
  + --background-secondary: #1C2541
  + --primary: #F4D06F
  + --secondary: #48CAE4
  + --text-primary: #F8FAFC
  + --text-secondary: #94A3B8
- Tailwind config update (tailwind.config.js):
  + colors.background: #0B132B
  + colors.backgroundSecondary: #1C2541
  + colors.primary: #F4D06F
  + colors.secondary: #48CAE4
  + colors.textPrimary: #F8FAFC
  + colors.textSecondary: #94A3B8
- Component color application:
  + Buttons: bg-primary (Champagne Gold) with hover glow effect
  + Active states: border-primary or text-primary
  + Key metrics: text-primary (Champagne Gold)
  + Highlights: text-secondary (Electric Cyan)
  + Headings: text-textPrimary (Off-White)
  + Body text: text-textSecondary (Silver-Gray)
  + Timestamps: text-textSecondary (Silver-Gray)

### 2.20 Modification 9: Typography & Motion (New 2026-06-24)

**Location:** Entire application, affects font loading and animations

**Functionality:**
- Font loading:
  + Load Inter or Plus Jakarta Sans font via @import in index.css
  + @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap')
  + Apply font-family: 'Inter', sans-serif to body element
- Micro-interactions:
  + Buttons:
    - Hover effect: scale(1.05) with 200ms ease-in-out transition
    - Hover glow: box-shadow with Champagne Gold glow (0 0 20px rgba(244, 208, 111, 0.5))
  + New feed items:
    - Fade-in animation: opacity 0 to 1 over 300ms
    - Slide-up animation: translateY(20px) to translateY(0) over 300ms
    - Animation timing: ease-in-out
- Smooth transitions:
  + All interactive elements: transition-all duration-200 ease-in-out
  + Hover states: transition-all duration-200 ease-in-out
  + Focus states: transition-all duration-200 ease-in-out
  + Color changes: transition-colors duration-200 ease-in-out

### 2.21 Modification 10: Admin Chat Controls (New 2026-06-24)

**Location:** Chat panel (Global Chat and Direct Messages tabs)

**Functionality:**
- Admin mute controls:
  + Admin can mute any user in live chat
  + Mute button visible only to admin users next to user messages
  + Click mute button: User cannot send messages in chat
  + Muted user sees disabled message input with text You have been muted
  + Unmute button: Admin can unmute user to restore messaging ability
- Mod role assignment:
  + Admin can select any user in chat and assign mod role
  + Mod assignment button visible only to admin users in user profile dropdown
  + Click assign mod button: User granted mod role
  + Mod users can mute other users but cannot assign other mods
  + Remove mod button: Admin can remove mod role from user
- Data storage:
  + Mute status stored in Supabase chat_roles table or profiles table
  + Columns: user_id, is_muted, is_mod, muted_by, muted_at
  + Real-time updates: Mute/unmute and mod assignment reflected immediately via Supabase real-time subscription
- UI indicators:
  + Muted users: Red muted badge next to username in chat
  + Mod users: Gold mod badge next to username in chat
  + Admin users: Champagne Gold admin badge next to username in chat

### 2.22 Modification 11: Admin Comment & Post Management (New 2026-06-24)

**Location:** Post detail pages, user profile pages, post moderation view

**Functionality:**
- Admin delete comment:
  + Delete button visible only to admin users on all comments
  + Click delete button: Show confirmation dialog Are you sure you want to delete this comment?
  + Confirm deletion: Remove comment from database (comments table)
  + Comment removed from UI immediately (optimistic UI)
  + Show success toast: Comment deleted successfully
- Admin delete rejected posts:
  + Delete button visible only to admin users in post moderation view
  + Delete button visible only to admin users on rejected posts in user profile sections
  + Click delete button: Show confirmation dialog Are you sure you want to permanently delete this post?
  + Confirm deletion: Remove post from database (posts table) and all associated media (post_media table)
  + Post removed from UI immediately (optimistic UI)
  + Show success toast: Post deleted successfully
- Data cleanup:
  + Deleting post also deletes all associated comments, likes, and media files from Supabase storage
  + Cascade delete: ON DELETE CASCADE foreign key constraints in database

### 2.23 Modification 12: Dashboard Video Updates (New 2026-06-24)

**Location:** Top of main content area, hero video player

**Functionality:**
- Video playback behavior:
  + Video file: iaaaa.mp4 (uploaded to tasks folder)
  + Audio file: tthe.mpeg (uploaded to tasks folder)
  + Video plays with audio from tthe.mpeg file
  + Video plays ONCE only (no loop)
  + After video completion: Display original poster/thumbnail image
  + Poster image: Static image shown before video starts and after video ends
- Video controls:
  + Play/pause button: User can manually control playback
  + Volume control: User can adjust audio volume
  + Fullscreen button: User can view video in fullscreen mode
- Splash video removal:
  + Splash/intro video (iaa.mp4) completely removed
  + No video shown on app open or after login
  + Dashboard loads immediately after successful login
  + All related code, localStorage flags, and modal components removed

---

## 3. Business Rules and Logic

### 3.1 Multi-Step Wizard Validation Rules
- Step 1 (Contact Info):
  + Email: Required, valid email format
  + Phone: Optional, valid phone format (10-15 digits)
- Step 2 (Demographics):
  + Age: Required, integer between 13-120
  + Location: Required, non-empty string
  + Quadrant Preference: Required, one of four quadrant options
- Step 3 (Final Review):
  + No validation, display-only summary
- Cannot proceed to next step if current step has validation errors
- Submit button disabled until all required fields valid

### 3.2 Advanced Filtering Logic
- Filter combination: All filters applied with AND logic (e.g., Quadrant 1 AND Active status)
- Date range filter: Filter by user registration date or last activity date (configurable)
- Empty filter result: Display No users match current filters message in table
- Filter persistence: Filters remain active when navigating away and returning to dashboard

### 3.3 Performance Analytics Data Rules
- API Latency calculation: Average of all API response times in selected time range
- Response Times: Min/max/avg calculated per endpoint, aggregated across all endpoints
- Uptime calculation: (Total time - Downtime) / Total time * 100%
- Data refresh interval: Auto-refresh every 5 minutes, manual refresh on button click
- Historical data retention: Store analytics data for 90 days, older data archived

### 3.4 Skeleton Loader Display Rules
- Show skeleton loader when:
  + Initial dashboard load (data not yet fetched)
  + Filters applied (data refetching)
  + Pagination change (new page data loading)
- Hide skeleton loader when:
  + Data fetch completes successfully
  + Data fetch fails (show error message instead)
- Skeleton row count: Match expected data row count (default 10 rows)

### 3.5 Optimistic UI Rollback Rules
- Optimistic update scenarios:
  + Like post: Increment like count immediately, decrement if server fails
  + Follow user: Add user to following list immediately, remove if server fails
  + Delete post: Remove post from feed immediately, restore if server fails
- Rollback trigger: Server returns error response (status code 4xx or 5xx)
- Rollback action: Revert UI to previous state, show error toast with failure reason
- Retry mechanism: Offer Retry button in error toast to re-attempt failed action

### 3.6 Activity Feed Update Rules
- Real-time updates: Use Supabase real-time subscription to activity_log table
- New activity notification: Show badge on Activity Feed header when new activities arrive
- Activity retention: Display last 50 activities, load more on scroll (50 per batch)
- Activity filtering: Admin-only filter shows only admin actions, hides user actions

### 3.7 Dashboard Layout Customization Rules
- Widget visibility: Hidden widgets not rendered in DOM (performance optimization)
- Widget order: Saved as array of widget IDs in order [widget1, widget3, widget2, widget5, widget4]
- Default layout: Classification Chart, Activity Log, Bounty Section, Live Status, Performance Analytics (in order)
- Layout sync: If user logged in, save layout to Supabase for cross-device sync; if guest, save to localStorage only

### 3.8 API Documentation Access Rules
- Public endpoints: Visible to all users (GET endpoints)
- Protected endpoints: Visible only to authenticated users (POST/PUT/DELETE endpoints)
- Admin endpoints: Visible only to admin users (e.g., DELETE /api/users/:id)
- Endpoint examples: Use placeholder data (e.g., :id replaced with 12345)

### 3.9 Accessibility Settings Application Rules
- Text size: Apply to all text elements via CSS custom property --base-font-size
- High contrast mode: Apply .high-contrast class to body, CSS defines high-contrast color palette
- Keyboard navigation hints: Show focus-visible outlines only when user navigates via keyboard (not mouse)
- Reduce motion: Apply prefers-reduced-motion: reduce media query, disable all CSS transitions and animations

### 3.10 Omni-Search Ranking Rules
- Search result ranking:
  + Exact match: Highest priority (username exactly matches query)
  + Prefix match: High priority (username starts with query)
  + Partial match: Medium priority (username contains query)
  + Fuzzy match: Low priority (username similar to query, Levenshtein distance <3)
- Result limit: Max 5 results per category (Users, Posts, API Docs)
- Search performance: Debounce input 300ms to avoid excessive API calls
- Search caching: Cache search results for 1 minute to reduce server load

### 3.11 Mobile/PC Layout Rules
- Mobile sidebar behavior:
  + Sidebar hidden by default, opened via hamburger menu
  + Sidebar overlay dismisses on outside click or close button click
  + Sidebar state not persisted (always closed on page load)
- Desktop sidebar behavior:
  + Sidebar always visible, cannot be hidden
  + Sidebar panels collapsible independently, state persisted in localStorage
- Activity Feed overflow prevention:
  + Mobile: Max height 300px with internal scroll
  + Desktop: Max height 400px with internal scroll
  + Scroll container has overflow-y: auto, overflow-x: hidden

### 3.12 Light Theme Contrast Rules
- All UI elements must meet WCAG AA contrast ratio in light theme
- Quadrant colors must be bright and saturated for visibility
- Chart colors must use high-contrast palette (no pastel colors)
- Text on colored backgrounds must have sufficient contrast (use white text on dark colors)

### 3.13 Dashboard Video Rules
- Video playback: Plays once with audio from tthe.mpeg, then stops
- Video controls: Always visible, user can pause/unmute/fullscreen
- Video loading: Show loading spinner while video buffers
- Video error: Display error message and fallback image if video fails to load
- Poster image: Displayed before video starts and after video ends

### 3.14 Splash Video Rules (REMOVED)
- Splash video feature completely removed as of 2026-06-24
- No splash video shown after login
- Dashboard loads immediately after successful login

### 3.15 Real-Time Chat Rules
- Message delivery: Messages sent via Supabase insert, delivered to recipients via real-time subscription
- Online status: User marked online when chat panel open, offline when closed or user logs out
- Unread count: Increment when new message received and chat panel closed, reset when panel opened
- Message read status: Mark message as read when recipient opens conversation
- Global chat access: All authenticated users can send/receive messages in global chat
- Direct message access: Any user can initiate direct message with any other user
- Message history: Load last 100 messages on conversation open, load more on scroll up

### 3.16 Enhanced Multimedia Post Rules (Updated)

#### 3.16.1 File Upload Validation Rules
- File type validation:
  + Images: Accept only JPEG, PNG, WebP
  + Videos: Accept only MP4, WebM
  + Documents: Accept only PDF, DOCX, TXT
  + Reject unsupported file types with error toast: Unsupported file type
- File size validation:
  + Images: Max 5MB per file
  + Videos: Max 50MB per file
  + Documents: Max 10MB for PDF/DOCX, max 2MB for TXT
  + Reject files exceeding size limits with error toast: File too large. Max [size] per file
- File count validation:
  + Images: Max 5 images per post
  + Videos: Max 1 video per post
  + Documents: Max 3 documents per post
  + Reject files exceeding count limits with error toast: Max [count] [type] per post

#### 3.16.2 MIME Validation Rules
- Magic byte validation:
  + Extract first 16 bytes of file
  + Send to validate-media-upload Edge Function
  + Edge Function validates true MIME type from magic bytes
  + Compare true MIME type with declared file type (from extension)
  + Reject if mismatch with error toast: File type mismatch. File may be corrupted or disguised
  + Reject if disallowed type with error toast: Disallowed file type
- Allowed MIME types:
  + Images: image/jpeg, image/png, image/webp
  + Videos: video/mp4, video/webm
  + Documents: application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document, text/plain

#### 3.16.3 Image Compression Rules
- Compression trigger: Images >1MB
- Compression process:
  + Load image into Canvas element
  + Resize if dimensions exceed 1920x1080 (maintain aspect ratio)
  + Export as WebP at 80% quality
  + Replace original file with compressed blob
- Compression result:
  + Target file size: <1MB
  + If compression fails, proceed with original file and show warning toast: Image compression failed. Uploading original file

#### 3.16.4 Upload Progress Rules
- Progress tracking:
  + Display progress bar per file during upload
  + Update progress percentage in real-time (0-100%)
  + Show completed state (green progress bar) when upload finishes
- Progress display:
  + Progress bar replaces file preview during upload
  + Multiple files: Show individual progress bar for each file
  + Upload order: Sequential upload (one file at a time)

#### 3.16.5 Video Thumbnail Generation Rules
- Thumbnail generation:
  + Extract first frame of video as thumbnail image
  + Use Canvas API to capture video frame
  + Export thumbnail as JPEG at 80% quality
  + Upload thumbnail to Supabase storage
  + Store thumbnail URL in post_media table thumbnail_url column
- Thumbnail fallback:
  + If thumbnail generation fails, use default video icon

#### 3.16.6 Post Media Display Rules
- Image display:
  + 1 image: Full width display
  + 2 images: Side-by-side grid (50% width each)
  + 3 images: Masonry grid (1 large image + 2 small images)
  + 4+ images: 2x2 grid with overflow count badge (e.g., +3 more)
  + Click image: Open lightbox view with full-size image
- Video display:
  + Display auto-generated thumbnail with play button overlay
  + Click play button: Play video inline in post card
  + Video player controls: Play/pause, volume, fullscreen
- Document display:
  + Display file type icon (PDF=red, DOCX=blue, TXT=gray)
  + Display file name and file size
  + Display download button
  + Click download button: Download file from Supabase storage

#### 3.16.7 CreatePost Component Usage Rules
- Component location:
  + Posts page: Embedded in page layout
  + SunNight page: Embedded in page layout
- Component behavior:
  + Same upload workflow on both pages
  + Same validation rules on both pages
  + Same media display on both pages
- Component state:
  + Reset form after successful post creation
  + Clear file previews after successful post creation
  + Show success toast after post created

### 3.17 Glassmorphism UI Rules (New)
- Backdrop-filter support: Check browser support, fallback to solid background if not supported
- Performance: Use backdrop-filter sparingly on mobile devices to avoid performance issues
- Transparency levels: Adjust bg-white/X values based on background content visibility
- Border visibility: Ensure 1px borders visible on all screen sizes and backgrounds

### 3.18 Dark Elegance Color Palette Rules (New)
- Color consistency: All components must use defined CSS variables or Tailwind color classes
- Contrast compliance: Ensure Champagne Gold (#F4D06F) and Electric Cyan (#48CAE4) meet WCAG AA contrast ratio on Deep Midnight Blue background
- Accent usage: Use Champagne Gold for primary actions, Electric Cyan for secondary highlights
- Text hierarchy: Use Off-White for headings, Silver-Gray for body text and timestamps

### 3.19 Typography & Motion Rules (New)
- Font loading: Ensure font loads before rendering text to avoid FOUT (Flash of Unstyled Text)
- Animation performance: Use transform and opacity for animations (GPU-accelerated)
- Reduced motion: Respect prefers-reduced-motion media query, disable animations if user prefers reduced motion
- Hover state timing: 200ms transition duration for all hover states

### 3.20 Admin Chat Controls Rules (New)
- Mute permission: Only admin users can mute/unmute users
- Mod permission: Only admin users can assign/remove mod role
- Mod capabilities: Mod users can mute/unmute users but cannot assign other mods
- Mute status: Muted users cannot send messages in global chat or direct messages
- Real-time updates: Mute/unmute and mod assignment reflected immediately for all users via Supabase real-time subscription

### 3.21 Admin Comment & Post Management Rules (New)
- Delete permission: Only admin users can delete comments and rejected posts
- Cascade delete: Deleting post also deletes all associated comments, likes, and media files
- Confirmation dialog: Show confirmation dialog before deleting comment or post
- Optimistic UI: Remove comment/post from UI immediately, rollback if server fails
- Success feedback: Show success toast after successful deletion

### 3.22 Dashboard Video Update Rules (New)
- Video plays once: No loop, video stops after completion
- Audio source: Audio from tthe.mpeg file, not from iaaaa.mp4 video file
- Poster image: Display poster image before video starts and after video ends
- Splash video removal: No splash video shown on app open or after login

---

## 4. Exception and Edge Cases

| Scenario | Handling |
|----------|----------|
| Multi-step wizard: User closes modal mid-entry | Show confirmation dialog: Discard unsaved changes? with Cancel and Discard buttons. If Discard, clear form data. |
| Advanced filtering: No users match filters | Display empty state message: No users match current filters. Try adjusting your filters. Show Reset Filters button. |
| Performance analytics: API monitoring service unavailable | Display error message: Unable to load performance data. Show Retry button. |
| Skeleton loader: Data fetch takes >10 seconds | Show timeout message: Loading is taking longer than expected. Check your connection. Offer Retry button. |
| Optimistic UI: Server returns error after optimistic update | Revert UI change, show error toast: Action failed: [error message]. Offer Retry button in toast. |
| Activity feed: Real-time subscription disconnects | Show warning banner: Live updates paused. Reconnecting... Attempt reconnection every 5 seconds. |
| Dashboard layout: Saved layout contains invalid widget IDs | Ignore invalid IDs, load valid widgets only. If all IDs invalid, reset to default layout. |
| API documentation: Endpoint example code too long | Truncate code to 10 lines, show Expand button to view full code in modal. |
| Accessibility: User enables high contrast mode and reduce motion simultaneously | Apply both settings, high contrast colors with no animations. |
| Omni-search: Search query contains special characters | Sanitize query (remove special chars), perform search on sanitized query. |
| Omni-search: User types very long query (>100 chars) | Truncate query to 100 chars, show warning: Search query too long. |
| Multi-step wizard: User navigates away from dashboard with unsaved wizard data | Do not show confirmation (wizard is modal, closing modal already confirmed). |
| Advanced filtering: User applies filters, then changes page | Filters persist across page changes (stored in URL query params). |
| Performance analytics: Historical data missing for selected time range | Display partial data with note: Some data unavailable for this period. |
| Skeleton loader: User rapidly switches between pages | Cancel previous data fetch, show skeleton for new page data fetch. |
| Optimistic UI: Multiple rapid actions (e.g., like/unlike post 5 times) | Queue actions, process sequentially. Show loading state during queue processing. |
| Activity feed: User scrolls to load more activities while new activities arrive | Prepend new activities to top of feed, continue loading older activities at bottom. |
| Dashboard layout: User drags widget outside grid bounds | Snap widget back to nearest valid grid position. |
| API documentation: User copies endpoint with placeholder :id | Copy full path including placeholder (e.g., /api/profiles/:id). User replaces manually. |
| Accessibility: User changes text size while page loading | Apply new text size immediately, may cause layout shift. |
| Omni-search: Search returns 0 results for all categories | Display No results found for [query]. Try different keywords. |
| Mobile sidebar: User opens sidebar, then rotates device to landscape | Sidebar remains open, adjusts to landscape layout. |
| Mobile sidebar: Activity Feed panel overflows viewport height | Panel has max-height and internal scroll, prevents overflow. |
| Light theme: Quadrant colors not visible on white background | Use bright saturated colors with dark borders for visibility. |
| Dashboard video: Video file iaaaa.mp4 not found in tasks folder | Display error message: Video not available and show placeholder image. |
| Dashboard video: Audio file tthe.mpeg not found in tasks folder | Play video without audio, show warning toast: Audio file not available. |
| Dashboard video: User's browser blocks autoplay | Display play button overlay, user must click to start video. |
| Dashboard video: Video completes, poster image not available | Display default placeholder image. |
| Chat: User sends message while offline | Queue message locally, send when connection restored. Show pending indicator. |
| Chat: Real-time subscription fails | Show error banner: Chat unavailable. Reconnecting... Retry every 5 seconds. |
| Chat: User receives message while chat panel closed | Show toast notification with sender and message preview. Increment unread badge. |
| Chat: User opens direct message with offline user | Show offline indicator, allow sending messages (delivered when recipient comes online). |
| Chat: Message text exceeds character limit (e.g., >1000 chars) | Truncate message to limit, show warning: Message too long. Max 1000 characters. |
| Multimedia post: User uploads image exceeding 5MB | Reject upload, show error toast: Image too large. Max 5MB per image. |
| Multimedia post: User uploads video exceeding 50MB | Reject upload, show error toast: Video too large. Max 50MB. |
| Multimedia post: User uploads unsupported file type | Reject upload, show error toast: Unsupported file type. |
| Multimedia post: Video thumbnail generation fails | Use default video icon as thumbnail. |
| Multimedia post: User uploads 6 images (exceeds limit of 5) | Reject 6th image, show error toast: Max 5 images per post. |
| Multimedia post: User clicks play on video in feed, video fails to load | Show error message: Video unavailable and display retry button. |
| Multimedia post: User downloads document, file not found in storage | Show error toast: File not found. |
| Multimedia post: User drags non-file item into drop zone | Ignore drop, show warning toast: Please drop valid files. |
| Multimedia post: User drags file into drop zone while upload in progress | Queue file for upload after current upload completes. |
| Multimedia post: MIME validation Edge Function returns error | Reject upload, show error toast: File validation failed. [error message]. |
| Multimedia post: MIME validation detects file type mismatch | Reject upload, show error toast: File type mismatch. File may be corrupted or disguised. |
| Multimedia post: Image compression fails | Proceed with original file, show warning toast: Image compression failed. Uploading original file. |
| Multimedia post: User uploads TXT file exceeding 2MB | Reject upload, show error toast: TXT file too large. Max 2MB. |
| Multimedia post: User uploads PDF/DOCX file exceeding 10MB | Reject upload, show error toast: Document too large. Max 10MB. |
| Multimedia post: User removes file from preview during upload | Cancel upload, remove file from preview. |
| Multimedia post: Upload progress stalls at 99% | Show timeout message after 30 seconds: Upload taking longer than expected. Offer Retry button. |
| Multimedia post: User submits post with no text and no media | Show error toast: Post cannot be empty. Add text or media. |
| CreatePost component: User switches between Posts and SunNight page with unsaved post | Do not persist unsaved post data across pages. Reset form on page change. |
| Glassmorphism: Browser does not support backdrop-filter | Fallback to solid background color (bg-background-secondary). |
| Glassmorphism: Performance issues on mobile devices | Reduce backdrop-filter blur intensity on mobile (blur(8px) instead of blur(12px)). |
| Dark Elegance: Champagne Gold not visible on certain backgrounds | Ensure sufficient contrast, use darker background or lighter gold shade. |
| Typography: Font fails to load from Google Fonts | Fallback to system font (sans-serif). |
| Motion: User has prefers-reduced-motion enabled | Disable all animations and transitions, apply instant state changes. |
| Admin chat: Admin tries to mute another admin | Prevent action, show error toast: Cannot mute admin users. |
| Admin chat: Mod tries to assign another user as mod | Prevent action, show error toast: Only admins can assign mod role. |
| Admin chat: User is muted, tries to send message | Disable message input, show message: You have been muted. |
| Admin chat: Real-time subscription fails to update mute status | Show warning banner: Chat status may be out of sync. Refresh page. |
| Admin comment: Admin deletes comment, server fails | Rollback deletion, show error toast: Failed to delete comment. [error message]. |
| Admin post: Admin deletes rejected post, associated media files fail to delete | Delete post record, show warning toast: Post deleted but some media files may remain. |
| Dashboard video: Video plays, audio file tthe.mpeg fails to load | Play video without audio, show warning toast: Audio unavailable. |
| Dashboard video: Video completes, user clicks play again | Restart video from beginning with audio. |

---

## 5. Acceptance Criteria

1. User opens dashboard on mobile device, clicks hamburger menu button in top-left corner
2. Left sidebar slides in from left as overlay panel, all sidebar sections (Filters, Activity Feed, API Docs, Accessibility) accessible
3. User clicks outside sidebar, sidebar dismisses and main content visible
4. User switches to light theme, all UI elements (quadrant colors, charts, text) clearly visible with high contrast
5. User views dashboard on desktop, sees video player at top of main content area playing iaaaa.mp4 video with audio from tthe.mpeg
6. Video plays once, then stops and displays poster image
7. User logs in, dashboard loads immediately without splash video
8. User clicks chat button in top bar, chat panel slides in from right
9. User views Global Chat tab, sees recent messages from all users
10. User types message in input field, clicks send button, message appears in chat feed immediately
11. Other users see new message in real-time without refreshing
12. Admin user sees mute button next to user messages in chat
13. Admin clicks mute button, user is muted and cannot send messages
14. Muted user sees disabled message input with text You have been muted
15. Admin clicks unmute button, user can send messages again
16. Admin selects user in chat, clicks assign mod button, user granted mod role
17. Mod user sees mute button next to user messages, can mute users
18. Mod user does not see assign mod button (only admin can assign mods)
19. Admin user views post with comments, sees delete button on all comments
20. Admin clicks delete comment button, confirmation dialog appears
21. Admin confirms deletion, comment removed from UI and database
22. Admin views post moderation view, sees delete button on rejected posts
23. Admin clicks delete post button, confirmation dialog appears
24. Admin confirms deletion, post and all associated media removed from database
25. User opens Posts page, sees CreatePost component with glassmorphic styling
26. CreatePost component has semi-transparent background with backdrop-filter blur
27. User drags 3 JPEG images into drop zone, images appear in preview area
28. User clicks submit button, progress bars appear showing upload percentage
29. Images upload to Supabase storage, post created with image URLs
30. Post appears in feed with glassmorphic card styling and 3 images in masonry grid
31. User views dashboard, all UI elements use Dark Elegance color palette
32. Background is Deep Midnight Blue, buttons are Champagne Gold, highlights are Electric Cyan
33. Headings are Off-White, body text and timestamps are Silver-Gray
34. User hovers over button, button scales up with glow effect (200ms transition)
35. New post appears in feed with fade-in and slide-up animation (300ms)
36. User views dashboard, text uses Inter or Plus Jakarta Sans font
37. All interactive elements have smooth transitions (200ms ease-in-out)
38. User enables prefers-reduced-motion, all animations disabled
39. User views dashboard on browser without backdrop-filter support, glassmorphic elements fallback to solid background
40. User views dashboard on mobile device, glassmorphic elements use reduced blur intensity for performance

---

## 6. Out of Scope for This Release

- Advanced analytics beyond API performance (e.g., user behavior analytics, conversion funnels)
- Multi-user collaborative dashboard editing (real-time co-editing of layout)
- Export dashboard data to PDF or CSV
- Dashboard templates (pre-built layouts for different user roles)
- Widget marketplace (third-party widgets)
- Mobile app version of dashboard (current scope is web only)
- Voice commands for dashboard navigation
- AI-powered dashboard insights and recommendations
- Integration with external monitoring tools (e.g., Datadog, New Relic)
- Custom widget creation by users (only pre-built widgets available)
- Dashboard sharing (share dashboard view with other users via link)
- Scheduled dashboard reports (email digest of dashboard metrics)
- Dashboard versioning (rollback to previous dashboard layout)
- Multi-language support for dashboard UI (English only)
- Dashboard performance benchmarking (compare dashboard load times across users)
- Advanced search operators in omni-search (e.g., AND, OR, NOT)
- Search result previews (hover over result to see preview)
- Saved searches (bookmark frequently used search queries)
- Search analytics (track most searched terms)
- Video streaming optimization (adaptive bitrate, CDN integration)
- Video editing features (trim, crop, filters)
- Live video streaming in chat
- Voice/video calls in chat
- Chat message encryption (end-to-end encryption)
- Chat message reactions (emoji reactions)
- Chat message threading (reply to specific message)
- Chat message search (search within conversation history)
- Chat file sharing beyond post attachments
- Chat group conversations (multi-user group chat)
- Post scheduling (schedule post for future publication)
- Post drafts (save post as draft before publishing)
- Post editing after publication
- Post analytics (view count, engagement metrics)
- Advanced media compression optimization (server-side compression, multiple quality tiers)
- Media format conversion beyond WebP (e.g., AVIF, HEIC)
- Animated GIF support in posts
- Audio file support in posts
- 3D model file support in posts
- Post templates (pre-designed post layouts)
- Post collaboration (co-author posts with other users)
- Batch file upload (upload multiple files simultaneously)
- Cloud storage integration (Google Drive, Dropbox)
- OCR for document text extraction
- Video transcoding (convert uploaded videos to multiple formats/resolutions)
- Image filters and effects (apply filters before posting)
- Watermarking for uploaded media
- Media library (reuse previously uploaded media across posts)
- Advanced MIME validation (deep file inspection beyond magic bytes)
- Virus scanning for uploaded files
- Duplicate file detection (prevent uploading same file twice)
- File versioning (track changes to uploaded files)
- Collaborative file editing (edit documents in-app)
- Custom glassmorphism intensity controls (user-adjustable blur levels)
- Theme customization beyond Dark Elegance palette (user-defined color schemes)
- Advanced animation controls (user-adjustable animation speed)
- Chat message translation (multi-language support)
- Chat message moderation (auto-filter profanity)
- Bulk user mute/unmute (mute multiple users at once)
- Scheduled mute/unmute (auto-unmute after time period)
- Mod activity log (track mod actions)
- Comment edit history (view previous versions of edited comments)
- Post restoration (restore deleted posts)
- Bulk post deletion (delete multiple posts at once)

---

**Note:** This requirements document describes the 10 original advanced features plus 12 modifications (Modifications 1-6 from previous version, plus 6 new modifications 7-12 added on 2026-06-24) to be integrated into the existing Zenith (Dashboard) page. All other features, pages, and functionality of the IDEOLOGICAL ARENAA application remain unchanged as described in the original PRD. The new features and modifications are designed to be modular and non-intrusive, enhancing the dashboard without disrupting existing functionality.