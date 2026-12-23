/** Calls the assistant, and turns every failure into a message that can be shown. */
export async function assistant<T>(body: object): Promise<T> {
  let res: Response
  try {
    res = await fetch('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  } catch {
    throw new Error('No connection. Check your network and try again.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong. Try again.')
  return data.result
}
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Try again.')

export function saveFile(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
