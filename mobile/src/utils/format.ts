export function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || 'U'
  );
}

export function formatDate(value: string | number | null, withTime: boolean): string {
  if (value === null || value === '') return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return withTime ? date.toLocaleString() : date.toLocaleDateString();
}
