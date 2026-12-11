import { DEFAULT_BANNER_PRESET } from '@/components/admin/banners/bannerConstants';

export interface CloudinaryUploadResult {
  kind: 'image' | 'video';
  url: string;
  publicId: string;
}

export const uploadBannerMediaToCloudinary = async (
  file: File
): Promise<CloudinaryUploadResult> => {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string;
  if (!cloudName) {
    throw new Error('VITE_CLOUDINARY_CLOUD_NAME সেট করা নেই।');
  }

  const uploadPreset =
    (import.meta.env.VITE_CLOUDINARY_BANNER_PRESET as string) || DEFAULT_BANNER_PRESET;
  const kind: 'image' | 'video' = file.type.startsWith('video/') ? 'video' : 'image';

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${kind}/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const result = await res.json();
  if (!res.ok || !result.secure_url) {
    throw new Error(result?.error?.message || 'আপলোড ব্যর্থ হয়েছে।');
  }

  return {
    kind,
    url: result.secure_url,
    publicId: result.public_id || '',
  };
};
