export function buildWhatsAppShareUrl(imageUrl: string, appUrl: string): string {
  const message = [
    'Pass on the goodness by creating a heartfelt note for someone you know:',
    appUrl,
    '',
    'Here is a note made for you:',
    imageUrl,
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export async function triggerImageDownload(url: string, fileName: string): Promise<void> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Download response was not ok');
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch {
    // Fallback for cross-origin signed URLs that block fetch CORS
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}
