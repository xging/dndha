export const resolveClassAsset = (
  assets: Readonly<Record<string, string>> | undefined,
  classId?: string | null,
): string | undefined => {
  const id = classId?.replace(/^class\./, '')
  return id && assets && Object.prototype.hasOwnProperty.call(assets, id) ? assets[id] : undefined
}
