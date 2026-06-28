import { ImageResponse } from 'next/og'
 
export const runtime = 'edge'
export const alt = 'Projects & Toolsets | Surya CN'
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = 'image/png'
 
export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: '#050505',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          border: '4px solid #0ff',
          padding: '40px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ color: '#0ff', fontSize: 40, fontFamily: 'monospace', letterSpacing: '0.1em', marginBottom: '20px' }}>
            &gt; LS -LA /PROJECTS
          </div>
          <div style={{ color: '#fff', fontSize: 72, fontWeight: 800, textAlign: 'center', marginBottom: '30px' }}>
            Projects & Toolsets
          </div>
          <div style={{ color: '#888', fontSize: 32, textAlign: 'center' }}>
            Automation, Anti-Cheat, & Validation
          </div>
          <div style={{ marginTop: '40px', display: 'flex', borderTop: '2px solid #333', paddingTop: '20px', width: '80%', justifyContent: 'center' }}>
            <div style={{ color: '#0ff', fontSize: 24, fontFamily: 'monospace' }}>
              thelazygeniusxd.com/products
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
