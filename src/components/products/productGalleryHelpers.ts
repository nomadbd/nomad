import { ProductMediaItem } from '@/components/products/productTypes';

export const getWrappedSlideIndex = (
  currentIndex: number,
  totalItems: number,
  direction: 'prev' | 'next'
): number => {
  if (totalItems <= 0) return 0;
  if (direction === 'prev') {
    return currentIndex > 0 ? currentIndex - 1 : totalItems - 1;
  }
  return currentIndex < totalItems - 1 ? currentIndex + 1 : 0;
};

export const isVideoMediaItem = (item?: ProductMediaItem): boolean => {
  return item?.media_type === 'video';
};
