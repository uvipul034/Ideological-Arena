// Default cartoon avatars for users without profile pictures
export const DEFAULT_AVATARS = [
  'https://miaoda-site-img.s3cdn.medo.dev/images/d25fd91e-ac5b-4394-83e7-55fe7d09afd8.jpg',
  'https://miaoda-site-img.s3cdn.medo.dev/images/06e81a90-7e99-45c8-a7d7-ba85dab8d9f6.jpg',
  'https://miaoda-site-img.s3cdn.medo.dev/images/862cddbe-f38d-47b5-9a2d-206ca1797dd1.jpg',
  'https://miaoda-site-img.s3cdn.medo.dev/images/254226a3-3012-486e-99f2-9f633e5978ce.jpg',
  'https://miaoda-site-img.s3cdn.medo.dev/images/6a8199b8-878f-4589-a5da-92130950864e.jpg',
  'https://miaoda-site-img.s3cdn.medo.dev/images/df0e9e51-5c5d-4e15-9fc9-e57a90aea67b.jpg',
  'https://miaoda-site-img.s3cdn.medo.dev/images/4469e341-5172-4056-acc3-73a262d4eae5.jpg',
  'https://miaoda-site-img.s3cdn.medo.dev/images/087f2b42-2b25-404b-b894-6793cb452252.jpg',
];

/**
 * Get a default avatar URL based on user ID
 * Uses consistent avatar for same user
 */
export function getDefaultAvatar(userId: string): string {
  if (!userId) return DEFAULT_AVATARS[0];
  
  // Create a simple hash from userId to get consistent avatar
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) - hash) + userId.charCodeAt(i);
    hash = hash & hash; // Convert to 32bit integer
  }
  
  const index = Math.abs(hash) % DEFAULT_AVATARS.length;
  return DEFAULT_AVATARS[index];
}

/**
 * Get avatar URL with fallback to default
 */
export function getAvatarUrl(avatarUrl: string | null | undefined, userId: string): string {
  return avatarUrl || getDefaultAvatar(userId);
}
