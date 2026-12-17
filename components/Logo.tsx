import { LOGO_MARK, LOGO_WORD, LOGO_VB, LOGO_H_TRANSFORM } from "@/lib/logo";

// The Perfume Darbar logo (client artwork). Colour comes from the text colour (currentColor).
// full: mark above the wordmark | mark: the PD bottle monogram only | word: the two-line wordmark only
// horizontal: mark to the left of the wordmark (header)
export default function Logo({ variant = "full", className = "", title = "Perfume Darbar" }: { variant?: "full" | "mark" | "word" | "horizontal"; className?: string; title?: string }) {
  return (
    <svg viewBox={LOGO_VB[variant]} className={className} fill="currentColor" role="img" aria-label={title}>
      {(variant === "full" || variant === "mark" || variant === "horizontal") && LOGO_MARK.map((d, i) => <path key={`m${i}`} d={d} />)}
      {(variant === "full" || variant === "word") && <path d={LOGO_WORD[0]} />}
      {variant === "horizontal" && <path d={LOGO_WORD[0]} transform={LOGO_H_TRANSFORM} />}
    </svg>
  );
}
