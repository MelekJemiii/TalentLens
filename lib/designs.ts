export type DesignId = 'plain' | 'side' | 'big' | 'night'

export interface Design {
  id: DesignId
  title: string
  about: string
  paper: string
  ink: string
  soft: string
  accent: string
  /** Colour of the band: a column for "side", the top for "big". */
  band?: string
  bandInk?: string
}

export const DESIGNS: Design[] = [
  { id: 'plain', title: 'Plain', about: 'The safest one for recruiting software.', paper: '#ffffff', ink: '#14201c', soft: '#4a5a54', accent: '#14201c' },
  { id: 'side', title: 'Side column', about: 'Skills and contact on the left.', paper: '#ffffff', ink: '#14201c', soft: '#4a5a54', accent: '#0b6b50', band: '#0b3d30', bandInk: '#ffffff' },
  { id: 'big', title: 'Big name', about: 'Your name is the first thing they see.', paper: '#ffffff', ink: '#14201c', soft: '#4a5a54', accent: '#9a3408', band: '#ffb27a', bandInk: '#14201c' },
  { id: 'night', title: 'Night', about: 'For a portfolio or a screen. Use Plain for printing.', paper: '#15201c', ink: '#ffffff', soft: '#b8c8c1', accent: '#7fe3bf' },
]
export const designOf = (id: DesignId) => DESIGNS.find((d) => d.id === id) ?? DESIGNS[0]
/** Sections that fit in the narrow column of "side". */
export const NARROW = ['skills', 'languages', 'other']
