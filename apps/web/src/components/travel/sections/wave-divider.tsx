/** Decorative batik-wave divider carried over from the legacy homepage. */
export function WaveDivider({ reverse = false }: { reverse?: boolean }) {
  return (
    <div aria-hidden="true" className="h-[60px] w-full overflow-hidden">
      <svg
        viewBox="0 0 1200 60"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block h-full w-full"
      >
        {reverse ? (
          <>
            <path
              d="M0,20 C150,45 350,5 600,25 C850,45 1050,5 1200,25 L1200,0 L0,0 Z"
              fill="#1b2560"
              opacity="0.06"
            />
            <path
              d="M0,10 C150,35 350,-5 600,15 C850,35 1050,-5 1200,15 L1200,0 L0,0 Z"
              fill="#f7941d"
              opacity="0.3"
            />
          </>
        ) : (
          <>
            <path
              d="M0,30 C150,60 350,0 600,30 C850,60 1050,0 1200,30 L1200,60 L0,60 Z"
              fill="#1a7aa3"
              opacity="0.08"
            />
            <path
              d="M0,40 C150,15 350,55 600,25 C850,-5 1050,45 1200,20 L1200,60 L0,60 Z"
              fill="#f7941d"
              opacity="0.35"
            />
          </>
        )}
      </svg>
    </div>
  );
}
