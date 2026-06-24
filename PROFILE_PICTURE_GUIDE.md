# 📸 Profile Picture Feature Guide

## How to Upload Profile Picture

### For Users:
1. **Navigate to Profile Page**
   - Click on your avatar in the top navigation
   - Select "Profile" from the dropdown menu

2. **Upload Picture**
   - Hover over your avatar on the profile page
   - Click the camera icon that appears
   - Click "Choose Picture" button
   - Select an image file from your device
   - Preview the image
   - Click "Upload Picture" to confirm

3. **Change Picture**
   - Follow the same steps as uploading
   - The new picture will replace the old one automatically

4. **Remove Picture**
   - Hover over your avatar
   - Click the camera icon
   - Click "Remove Picture" button
   - Confirm the action

### For Admins:
Admins have the same profile picture functionality as regular users, plus:
- Can view all user avatars in the admin panel
- Can manage user profiles including avatars
- Avatar changes are logged in audit logs

## Technical Details

### Supported Formats:
- JPG/JPEG
- PNG
- GIF
- WebP

### File Size Limit:
- Maximum: 2MB per image
- Recommended: Under 1MB for faster loading

### Image Recommendations:
- **Dimensions**: Square images work best (e.g., 400x400px)
- **Minimum Size**: 200x200px for good quality
- **Aspect Ratio**: 1:1 (square) is ideal
- **File Type**: PNG for logos, JPG for photos

### Storage Location:
- All avatars are stored in Supabase Storage
- Path format: `avatars/{user_id}/avatar.{ext}`
- Public read access for all users
- Only owner can upload/delete their avatar

## Features

### Avatar Display:
- ✅ Shown in navigation header
- ✅ Displayed on profile page
- ✅ Visible in posts and comments
- ✅ Shown in activity logs
- ✅ Appears in user lists
- ✅ Displayed in admin panel

### Fallback Behavior:
- If no avatar is uploaded, colorful initials are shown
- Initials are generated from username
- Background color is unique per user
- Smooth transition when avatar is added

### Security:
- ✅ Users can only upload their own avatar
- ✅ Admins can manage any user's avatar
- ✅ File type validation
- ✅ File size validation
- ✅ Secure storage with RLS policies
- ✅ Automatic cleanup of old avatars

## Auto-Follow Admin Feature

### How It Works:
1. **On Signup**:
   - New users automatically follow the first admin
   - Welcome notification is sent
   - Admin profile is highlighted

2. **Benefits**:
   - New users immediately see admin's posts
   - Admin can communicate with all users
   - Creates community connection

3. **Admin Profile**:
   - First registered admin is auto-followed
   - Admin can post announcements
   - Admin avatar is prominently displayed

## Troubleshooting

### Upload Fails:
- **Check file size**: Must be under 2MB
- **Check file type**: Must be image format
- **Check internet connection**: Ensure stable connection
- **Try again**: Refresh page and retry

### Avatar Not Showing:
- **Clear cache**: Refresh browser cache
- **Check upload**: Verify upload completed successfully
- **Wait a moment**: May take a few seconds to update
- **Check permissions**: Ensure you're logged in

### Can't Delete Avatar:
- **Check ownership**: Can only delete your own avatar
- **Try refresh**: Reload the page
- **Contact admin**: If issue persists

## Best Practices

### For Users:
1. Use a clear, recognizable photo
2. Keep file size reasonable (under 500KB)
3. Use square images for best results
4. Update avatar periodically
5. Use appropriate images (no offensive content)

### For Admins:
1. Use professional avatar
2. Make avatar easily recognizable
3. Update avatar to reflect role
4. Monitor user avatars for inappropriate content
5. Set example with quality avatar

## API Usage (For Developers)

### Upload Avatar:
```typescript
import { profilesApi } from '@/db/api';

const file = // File object from input
const avatarUrl = await profilesApi.uploadAvatar(userId, file);
```

### Delete Avatar:
```typescript
await profilesApi.deleteAvatar(userId);
```

### Display Avatar:
```typescript
import { UserAvatar } from '@/components/profile/UserAvatar';

<UserAvatar profile={profile} size="md" />
```

### Upload Component:
```typescript
import { AvatarUpload } from '@/components/profile/AvatarUpload';

<AvatarUpload 
  profile={profile} 
  onAvatarUpdate={(url) => console.log('New avatar:', url)}
  size="lg"
/>
```

## Support

If you encounter any issues with profile pictures:
1. Check this guide first
2. Try the troubleshooting steps
3. Contact your administrator
4. Report bugs through the feedback system

---

**Note**: Profile pictures are an important part of your identity in The Ideological Arena. Choose wisely and keep it professional! 🎨
