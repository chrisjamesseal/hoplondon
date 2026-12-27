/** Leap's frog, drawn in one thin line. It takes the colour and size of the text around it */
export function Frog({ size = '1.2em' }: { size?: number | string }) {
  return (
    <svg className="frog-mark" viewBox="4 6 56 52" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10 37c0-5 1.6-9 4.6-11.8C12.8 17.6 17 11.5 23 11.5c4 0 6.8 2.5 7.6 6q1.4-.2 2.8 0c.8-3.5 3.6-6 7.6-6 6 0 10.2 6.1 8.4 13.700C52.4 28 54 32 54 37c0 10-9.5 15.5-22 15.5S10 47 10 37Z" />
      <path d="M20 37.5c3.2 3.700 7.2 5.5 12 5.5s8.8-1.8 12-5.5" />
      <circle cx="22.5" cy="21.5" r="1.4" fill="currentColor" />
      <circle cx="41.5" cy="21.5" r="1.4" fill="currentColor" />
    </svg>
  )
}
