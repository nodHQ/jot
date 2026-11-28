"use client";

import { useEffect } from "react";

const titles = [
  "jot - your notes have plans",
  "jot - a sentence is brewing",
  "jot - the blank page waved",
  "jot - coffee and commas",
  "jot - pencils reporting for duty",
  "jot - the bookmark saved your seat",
  "jot - a draft is waking up",
  "jot - the pages are whispering",
  "jot - one idea, one page",
  "jot - ink still drying",
  "jot - the margins look peaceful",
  "jot - your next post starts here",
];

export function LandingTabTitle() {
  useEffect(() => {
    const previous = document.title;
    const update = () => {
      const choices = titles.filter((title) => title !== document.title);
      document.title = choices[Math.floor(Math.random() * choices.length)]!;
    };
    update();
    const timer = window.setInterval(update, 5000);
    return () => {
      window.clearInterval(timer);
      if (titles.includes(document.title)) document.title = previous;
    };
  }, []);
  return null;
}
