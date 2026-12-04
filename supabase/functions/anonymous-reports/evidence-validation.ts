export function evidenceMetadataMatches(
  declaredSize: number,
  declaredType: string,
  actualSize: unknown,
  actualType: unknown,
): boolean {
  return Number(actualSize) === Number(declaredSize)
    && String(actualType ?? "").toLowerCase() === String(declaredType).toLowerCase();
}
