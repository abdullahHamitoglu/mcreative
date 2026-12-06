// The wordmark is white, so it carries its own dark plate: it stays readable in both admin themes.
export default function MCreativeLogo() {
  return (
    <span style={{ display: 'inline-flex', padding: '18px 28px', borderRadius: 18, background: '#060C1C' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/brand/logo-on-dark.svg" alt="M Creative" style={{ width: 186, height: 36, objectFit: 'contain' }} />
    </span>
  )
}
