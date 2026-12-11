import { PINNED_SORT_ORDER } from '@/components/banners/bannerConstants';
import { BannerItem } from '@/components/banners/bannerTypes';

export const optimizeCloudinaryImage = (url: string): string => {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  return url.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
};

export const optimizeCloudinaryVideo = (url: string): string => {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/video/upload/')) {
    return url;
  }
  return url.replace('/video/upload/', '/video/upload/f_auto,q_auto/');
};

export const filterActiveScheduledBanners = (
  items: BannerItem[],
  nowMs: number = Date.now()
): BannerItem[] => {
  return items.filter((item) => {
    if (item.start_date) {
      const start = new Date(item.start_date).getTime();
      if (!Number.isNaN(start) && start > nowMs) return false;
    }
    if (item.end_date) {
      const end = new Date(item.end_date).getTime();
      if (!Number.isNaN(end) && end < nowMs) return false;
    }
    return true;
  });
};

export const arrangeBanners = (items: BannerItem[]): BannerItem[] => {
  if (items.length <= 1) return items;

  const pinnedFirst = items.filter(
    (item) => Number(item.sort_order) === PINNED_SORT_ORDER
  );
  const randomPool = items.filter(
    (item) => Number(item.sort_order) !== PINNED_SORT_ORDER
  );

  for (let i = randomPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [randomPool[i], randomPool[j]] = [randomPool[j], randomPool[i]];
  }

  return [...pinnedFirst, ...randomPool];
};
