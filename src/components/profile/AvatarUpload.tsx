import { useState, useRef } from 'react';
import { Camera, Trash2, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { profilesApi } from '@/db/api';
import type { Profile } from '@/types';

interface AvatarUploadProps {
  profile: Profile;
  onAvatarUpdate: (avatarUrl: string | null) => void;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function AvatarUpload({ profile, onAvatarUpdate, size = 'lg' }: AvatarUploadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const sizeClasses = {
    sm: 'h-12 w-12',
    md: 'h-16 w-16',
    lg: 'h-24 w-24',
    xl: 'h-32 w-32'
  };

  const iconSizes = {
    sm: 16,
    md: 20,
    lg: 24,
    xl: 28
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid File',
        description: 'Please select an image file (JPG, PNG, GIF, WebP)',
        variant: 'destructive'
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: 'File Too Large',
        description: 'Please select an image smaller than 2MB',
        variant: 'destructive'
      });
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    try {
      const avatarUrl = await profilesApi.uploadAvatar(profile.id, selectedFile);
      onAvatarUpdate(avatarUrl);
      toast({
        title: 'Success! ✨',
        description: 'Profile picture updated successfully'
      });
      setIsOpen(false);
      setPreviewUrl(null);
      setSelectedFile(null);
    } catch (error) {
      console.error('Avatar upload error:', error);
      toast({
        title: 'Upload Failed',
        description: 'Failed to upload profile picture. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    setIsUploading(true);
    try {
      await profilesApi.deleteAvatar(profile.id);
      onAvatarUpdate(null);
      toast({
        title: 'Removed',
        description: 'Profile picture removed successfully'
      });
      setIsOpen(false);
    } catch (error) {
      console.error('Avatar delete error:', error);
      toast({
        title: 'Delete Failed',
        description: 'Failed to remove profile picture. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsUploading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      <div className="relative group">
        <Avatar className={sizeClasses[size]}>
          <AvatarImage src={profile.avatar_url || undefined} alt={profile.username} />
          <AvatarFallback className="bg-primary text-primary-foreground text-lg font-semibold">
            {getInitials(profile.username)}
          </AvatarFallback>
        </Avatar>
        <button
          onClick={() => setIsOpen(true)}
          className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          aria-label="Change profile picture"
        >
          <Camera className="text-white" size={iconSizes[size]} />
        </button>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Profile Picture</DialogTitle>
            <DialogDescription>
              Upload a new profile picture or remove the current one
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="flex justify-center">
              <Avatar className="h-32 w-32">
                <AvatarImage 
                  src={previewUrl || profile.avatar_url || undefined} 
                  alt={profile.username} 
                />
                <AvatarFallback className="bg-primary text-primary-foreground text-3xl font-semibold">
                  {getInitials(profile.username)}
                </AvatarFallback>
              </Avatar>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            <div className="flex flex-col gap-2">
              {previewUrl ? (
                <>
                  <Button
                    onClick={handleUpload}
                    disabled={isUploading}
                    className="w-full"
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    {isUploading ? 'Uploading...' : 'Upload Picture'}
                  </Button>
                  <Button
                    onClick={() => {
                      setPreviewUrl(null);
                      setSelectedFile(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                    }}
                    variant="outline"
                    className="w-full"
                  >
                    <X className="mr-2 h-4 w-4" />
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    variant="default"
                    className="w-full"
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    Choose Picture
                  </Button>
                  {profile.avatar_url && (
                    <Button
                      onClick={handleDelete}
                      disabled={isUploading}
                      variant="destructive"
                      className="w-full"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      {isUploading ? 'Removing...' : 'Remove Picture'}
                    </Button>
                  )}
                </>
              )}
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p>• Supported formats: JPG, PNG, GIF, WebP</p>
              <p>• Maximum file size: 2MB</p>
              <p>• Recommended: Square image, at least 200x200px</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
