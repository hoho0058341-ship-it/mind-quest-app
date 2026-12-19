export async function shareText(text: string): Promise<'shared' | 'copied'> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    await navigator.share({ text });
    return 'shared';
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return 'copied';
  }
  throw new Error('مشاركة النص غير متاحة في هذا المتصفح.');
}
