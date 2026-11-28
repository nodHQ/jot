import { PixelArt } from "./world/pixel";
import { paintSky } from "./world/pixel-sky";
import { Critter } from "./world/critters";

const cells = paintSky({
  cols: 360,
  rows: 80,
  horizon: 66,
  hills: [66, 72, 78],
  clouds: [{ row: 16, col: 35, small: true }],
  sun: { row: 6, col: 320, radius: 10 },
  seed: 31,
});

/** Paper and ink illustrations using the same palette as the account pages. */
export function LegalArtwork({ privacy }: { privacy: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="group relative isolate flex h-[30svh] w-full items-center justify-center overflow-hidden bg-sky"
    >
      <PixelArt cols={360} rows={80} cells={cells} fit="cover" soft className="-z-10" />
      <svg
        viewBox="0 0 360 240"
        fill="none"
        className="h-full w-auto max-w-full drop-shadow-[0_6px_0_rgba(0,60,120,.12)] transition-transform duration-500 motion-safe:group-hover:-translate-y-1 motion-reduce:transition-none"
      >
        <path d="m111 48 143-9 12 161-143 9z" fill="#ffd34d" stroke="#24466c" strokeWidth="2" />
        <rect
          x="102"
          y="35"
          width="145"
          height="164"
          rx="4"
          fill="white"
          stroke="#24466c"
          strokeWidth="2"
        />
        <path
          d="M122 60h50M122 83h104M122 97h86M122 111h97"
          stroke="#d8e6f6"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {privacy ? (
          <g stroke="#24466c" strokeWidth="3">
            <path d="M163 145v-13a16 16 0 0 1 32 0v13" />
            <rect x="152" y="143" width="54" height="39" rx="7" fill="#a6dcff" />
            <path d="M179 158v10" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <rect x="123" y="137" width="103" height="38" rx="7" fill="#eaf7ee" />
            <path
              d="m143 155 8 8 15-17"
              stroke="#398150"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M181 155h27" stroke="#398150" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
      </svg>
      <Critter
        kind={privacy ? "bookmark" : "book"}
        className="absolute bottom-7 right-7 size-9 -rotate-6"
      />
    </div>
  );
}
