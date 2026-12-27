/** Leap's frog, sitting ready to jump, drawn in one thin line. It takes the colour and size of the text around it */
export function Frog({ size = '1.2em' }: { size?: number | string }) {
  return (
    <svg className="frog-mark" viewBox="5 2 95 95" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M91 34.5c0 6.5-7.5 11-17 12 1 9.5-2 18.5-7.5 25.5l3.5 11h10" />
      <path d="M91 34.5c-1-4.5-5-7-10-8a10.2 10.2 0 0 0-20-1C44 28.5 22 42 14 67c-2.5 9 0 16 8.5 16H54" />
      <path d="M54 83c-5.5-1.5-9-4.3-11.5-7.5 8-3.2 11.5-10 9-17-3-8-13-10-21-4.5-9 6-10.5 18-3 29" />
      <circle cx="71.5" cy="28.5" r="4" fill="currentColor" stroke="none" />
    </svg>
  )
}
