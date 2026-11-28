"use client";
import { motion, useReducedMotion } from "motion/react";
import { Critter } from "./world/critters";

type Variant = "login" | "signup" | "recovery";

/** Three paper worlds, drawn for the auth panel rather than cropped from the hero. */
export function AuthArtwork({ variant }: { variant: Variant }) {
  const reduced = useReducedMotion();
  const float = reduced ? {} : { y: [0, -7, 0] };
  return (
    <div aria-hidden="true" className="group relative mx-auto aspect-square w-full max-w-lg">
      <svg
        viewBox="0 0 480 480"
        className="absolute inset-0 size-full drop-shadow-[0_8px_0_rgba(0,60,120,.12)]"
        fill="none"
      >
        {variant === "signup" ? (
          <>
            <path
              d="m116 148 230-23 22 247-230 23z"
              fill="#ffd34d"
              stroke="#24466c"
              strokeWidth="2"
            />
            <path
              d="m133 122 230 16-18 247-230-16z"
              fill="#fff1c2"
              stroke="#24466c"
              strokeWidth="2"
            />
            <motion.g
              initial={false}
              animate={reduced ? {} : { y: [0, -8, 0], rotate: [-2, 1, -2] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            >
              <rect
                x="133"
                y="115"
                width="216"
                height="256"
                rx="3"
                fill="white"
                stroke="#24466c"
                strokeWidth="2"
              />
              <path d="M159 149h52" stroke="#1e6de0" strokeWidth="6" strokeLinecap="round" />
              <text x="159" y="198" fill="#24466c" fontSize="23" fontFamily="inherit">
                Your first page.
              </text>
              <path
                d="M159 225h162m-162 17h143m-143 17h155m-155 17h111"
                stroke="#d8e6f6"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <rect x="159" y="309" width="111" height="29" rx="8" fill="#eaf7ee" />
              <text x="174" y="328" fill="#398150" fontSize="12">
                Ready for the world
              </text>
            </motion.g>
          </>
        ) : variant === "login" ? (
          <>
            <path d="M94 349h300l-20 25H113z" fill="#ffd34d" stroke="#24466c" strokeWidth="2" />
            <rect
              x="111"
              y="139"
              width="268"
              height="211"
              rx="3"
              fill="#fff"
              stroke="#24466c"
              strokeWidth="2"
            />
            <path d="M112 174h266" stroke="#d8e6f6" strokeWidth="2" />
            <circle cx="132" cy="157" r="4" fill="#ffb86b" />
            <circle cx="146" cy="157" r="4" fill="#86cf9e" />
            <text x="143" y="216" fill="#24466c" fontSize="22" fontFamily="inherit">
              Back to your ideas.
            </text>
            <path
              d="M143 241h197m-197 18h174m-174 18h190"
              stroke="#d8e6f6"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <motion.path
              d="M143 299v19"
              stroke="#0866ff"
              strokeWidth="2"
              animate={reduced ? {} : { opacity: [1, 1, 0, 0, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            />
            <path
              d="m311 111 17-25 13 8-17 25-16 11z"
              fill="#ffdc72"
              stroke="#c99531"
              strokeWidth="2"
            />
          </>
        ) : (
          <>
            <path
              d="m113 215 127-99 127 99v139H113z"
              fill="#b6d4ff"
              stroke="#24466c"
              strokeWidth="2"
            />
            <motion.g
              initial={false}
              animate={float}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            >
              <rect
                x="148"
                y="147"
                width="184"
                height="171"
                rx="3"
                fill="white"
                stroke="#24466c"
                strokeWidth="2"
              />
              <rect
                x="218"
                y="193"
                width="44"
                height="35"
                rx="8"
                fill="#fff0bc"
                stroke="#cea747"
                strokeWidth="2"
              />
              <path d="M226 193v-9a14 14 0 0 1 28 0v9" stroke="#cea747" strokeWidth="3" />
              <path
                d="M179 252h122m-103 16h84"
                stroke="#d8e6f6"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </motion.g>
            <path
              d="m113 215 127 93 127-93v139H113z"
              fill="#d7e8ff"
              stroke="#24466c"
              strokeWidth="2"
            />
            <path d="m113 354 127-89 127 89" fill="#e9f2ff" stroke="#24466c" strokeWidth="2" />
            <circle cx="350" cy="154" r="25" fill="#ffdc72" />
            <path
              d="m339 154 8 8 14-16"
              stroke="#986d16"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </svg>
      <motion.div
        className="absolute bottom-[15%] left-[8%] size-16"
        animate={float}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        whileHover={reduced ? {} : { rotate: -10, scale: 1.08 }}
      >
        <Critter
          kind={variant === "login" ? "book" : variant === "signup" ? "page" : "letter"}
          className="size-full"
        />
      </motion.div>
      <motion.div
        className="absolute right-[6%] top-[28%] size-14"
        animate={reduced ? {} : { y: [0, -10, 0], rotate: [-7, 3, -7] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <Critter kind={variant === "recovery" ? "heart" : "plane"} className="size-full" />
      </motion.div>
    </div>
  );
}
