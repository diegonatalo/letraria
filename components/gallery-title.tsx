"use client";

import { useRef } from "react";
import { AsciiLogo } from "@/components/ascii-logo";
import { useFocusOnNavigation } from "@/hooks/use-focus-on-navigation";

/** O título da galeria, que recebe o foco de quem volta de uma obra. */
export const GalleryTitle = () => {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useFocusOnNavigation(titleRef);
  return <AsciiLogo titleRef={titleRef} />;
};
