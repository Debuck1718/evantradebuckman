export function localDateTimeToIso(value: string): string {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) {
    throw new Error("Please enter a valid date and time.");
  }
  return date.toISOString();
}
