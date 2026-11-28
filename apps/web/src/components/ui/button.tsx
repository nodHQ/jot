import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const press =
  "transition-[background-color,border-color,color] duration-200 ease-out motion-reduce:transition-none";
export const primaryButtonSurface =
  "border border-[#0866ff] bg-[#0866ff] bg-[linear-gradient(180deg,rgba(255,255,255,.20),rgba(255,255,255,0))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_1px_2px_rgba(0,0,0,.08)] hover:bg-[#0055df] active:bg-[#0048bd]";

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-sky/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Primary: the main action. Outline: alternatives. Ghost/link: tertiary utilities.
        primary: `${primaryButtonSurface} ${press}`,
        secondary: `border border-[#dedede] bg-white text-ink shadow-sm hover:bg-[#f5f5f5] active:bg-[#ebebeb] ${press}`,
        tertiary: `text-foreground hover:bg-sky-soft active:bg-sky-soft/70 ${press}`,
        default: `${primaryButtonSurface} ${press}`,
        sky: `${primaryButtonSurface} ${press}`,
        cloud: `border border-white/80 bg-white text-[#1769d2] shadow-sm hover:bg-[#edf5ff] active:bg-[#dfedff] ${press}`,
        outline: `border border-[#dedede] bg-white text-ink shadow-sm hover:bg-[#f5f5f5] active:bg-[#ebebeb] ${press}`,
        destructive: `border border-destructive bg-destructive text-white shadow-sm hover:bg-[#bd2330] active:bg-[#a71f2a] ${press}`,
        ghost: `text-foreground hover:bg-sky-soft active:bg-sky-soft/70 ${press}`,
        link: "rounded-none text-sky-deep underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3.5 text-xs",
        lg: "h-12 px-6 text-[15px]",
        landing: "h-12 w-36 px-4 text-[15px] sm:w-40",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
