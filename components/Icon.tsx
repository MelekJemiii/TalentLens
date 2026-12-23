const PATHS = {
  up: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  check: 'M4 12.5l5 5L20 6.500',
  x: 'M5 5l14 14M19 5L5 19',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  mic: 'M12 15a3.500 3.500 0 003.500-3.500v-5a3.500 3.500 0 00-7 0v5A3.500 3.500 0 0012 15zM5 11.500a7 7 0 0014 0M12 18.500V22',
  plus: 'M12 5v14M5 12h14',
  right: 'M9 6l6 6-6 6',
  save: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 018 0v3',
} as const
export type IconName = keyof typeof PATHS

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
