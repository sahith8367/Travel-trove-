export async function shareUrl({ title, text, url = window.location.href, copiedMessage = 'Link copied to clipboard!' }) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return '';
    }
    await navigator.clipboard.writeText(url);
    return copiedMessage;
  } catch {
    return `Share link ready: ${url}`;
  }
}
