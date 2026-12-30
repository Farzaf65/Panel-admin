export function resolveMediaUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('telegram_file:')) {
    const fileId = url.replace('telegram_file:', '');
    return `/api/media/telegram/${encodeURIComponent(fileId)}`;
  }
  if (url.startsWith('telegram_video:')) {
    const fileId = url.replace('telegram_video:', '');
    return `/api/media/telegram/${encodeURIComponent(fileId)}`;
  }
  return url;
}
