import { extendTailwindMerge } from "tailwind-merge";
import { joinStrings } from "./join-strings";

// Keep semantic font sizes independent of text colors such as text-muted.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "lead",
        "body",
        "body-sm",
        "label-lg",
        "label",
        "caption",
        "caption-strong",
      ],
    },
  },
});

export const interactiveTransitionClassName =
  "transition-[background-color,border-color,color,box-shadow,opacity] duration-200 ease-out motion-reduce:transition-none";

export const interactiveMotionTransitionClassName =
  "transition-[background-color,border-color,color,box-shadow,opacity,transform] duration-200 ease-out motion-reduce:transition-none";

export function cn(...classNames: Array<false | null | string | undefined>) {
  return twMerge(joinStrings(classNames, " "));
}
