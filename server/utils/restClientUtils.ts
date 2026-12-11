export default function idempotencyKey(group: string, key: string): Record<string, string> {
  return { 'Idempotency-Key': `${group}:${key}` }
}

export const confirmWarningsQuery = (confirmWarnings?: boolean): { confirmWarnings: true } | undefined =>
  confirmWarnings ? { confirmWarnings: true } : undefined
