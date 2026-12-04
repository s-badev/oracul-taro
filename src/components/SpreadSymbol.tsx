import { PanelsTopLeft, RectangleVertical, GalleryHorizontalEnd } from "lucide-react";
import type { SpreadId } from "@/data/misc";

export function SpreadSymbol({ id, className = "h-7 w-7" }: { id: SpreadId; className?: string }) {
  const Icon = id === "one" ? RectangleVertical : id === "three" ? GalleryHorizontalEnd : PanelsTopLeft;
  return <Icon className={className} strokeWidth={1.4} aria-hidden="true" />;
}