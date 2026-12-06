export function maskEmail(email: string | null | undefined): string {
  const trimmedEmail = email?.trim();

  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return '-';
  }

  const [localPart, domain] = trimmedEmail.split('@');
  const visibleLength = localPart.length > 2 ? 2 : localPart.length - 1;

  return `${localPart.slice(0, visibleLength)}****@${domain}`;
}
