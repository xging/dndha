export const parseFreeInteger = (raw: string): number | null => {
  const parsed = Number(raw)
  return raw.trim() && Number.isSafeInteger(parsed) ? parsed : null
};
