import { ImageResponse } from 'next/og'

export const alt = 'TalentLens: a resume that answers the job'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** The picture that appears when someone shares a link to the site. */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0b3d30', color: '#fff', padding: '52px 64px 0' }}>
        <div style={{ fontSize: 34, fontWeight: 700 }}>TalentLens</div>
        <div style={{ fontSize: 104, letterSpacing: -5, lineHeight: 1, marginTop: 22, fontWeight: 700 }}>A resume that answers the job</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, background: '#fff', color: '#14201c', borderRadius: '24px 24px 0 0', padding: '34px 44px', marginTop: 46, fontSize: 32, flex: 1 }}>
          <div style={{ display: 'flex', textDecoration: 'line-through', color: '#5a6963' }}>Responsible for the performance of the website</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontWeight: 700 }}>
            Improved the performance of the website,
            <div style={{ display: 'flex', background: '#ffd9a8', borderRadius: 10, padding: '2px 16px' }}>by how much?</div>
          </div>
        </div>
      </div>
    ),
    size
  )
}
