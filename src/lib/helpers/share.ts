export function canShareFiles(sampleFile?: File): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const file =
      sampleFile ??
      new File([new Uint8Array([137, 80, 78, 71])], 'note.png', {
        type: 'image/png',
      });
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export function buildNoteShareCaption(siteUrl: string): string {
  return `Pass on the goodness. Create a handwritten note for someone you know: ${siteUrl}`;
}

export async function fetchImageAsFile(url: string, fileName: string): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch image (${response.status})`);
  }
  const blob = await response.blob();
  return new File([blob], fileName, { type: blob.type || 'image/png' });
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

export function isAbortError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const name = 'name' in error ? String((error as { name?: unknown }).name) : '';
  return name === 'AbortError' || name === 'NotAllowedError';
}
