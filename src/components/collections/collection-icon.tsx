"use client";

import {
  BookOpen,
  Briefcase,
  Code2,
  Film,
  Flame,
  Globe,
  GraduationCap,
  Leaf,
  Plane,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  "book-open": BookOpen,
  "graduation-cap": GraduationCap,
  briefcase: Briefcase,
  plane: Plane,
  code: Code2,
  film: Film,
  flame: Flame,
  globe: Globe,
  sparkles: Sparkles,
  leaf: Leaf,
};

export function CollectionIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICONS[name] ?? BookOpen;
  return <Icon className={cn("size-4", className)} />;
}
