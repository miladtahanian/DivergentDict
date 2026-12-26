import {
  BarChart3,
  BookOpen,
  BookText,
  FolderOpen,
  History,
  Layers,
  LayoutDashboard,
  ListChecks,
  PenLine,
  Repeat2,
  Settings,
  Sparkles,
  Library,
  Info,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  labelKey: string;
  icon: LucideIcon;
}

export const LEARN_NAV: NavItem[] = [
  { href: "/dashboard", labelKey: "navigation.dashboard", icon: LayoutDashboard },
  { href: "/dictionary", labelKey: "navigation.dictionary", icon: BookOpen },
  { href: "/word-of-the-day", labelKey: "navigation.wordOfTheDay", icon: Sparkles },
  { href: "/vocabulary", labelKey: "navigation.vocabulary", icon: Library },
  { href: "/collections", labelKey: "navigation.collections", icon: FolderOpen },
  { href: "/flashcards", labelKey: "navigation.flashcards", icon: Layers },
  { href: "/review", labelKey: "navigation.review", icon: Repeat2 },
  { href: "/quizzes", labelKey: "navigation.quizzes", icon: ListChecks },
];

export const WORKSPACE_NAV: NavItem[] = [
  { href: "/reading", labelKey: "navigation.reading", icon: BookText },
  { href: "/writing", labelKey: "navigation.writing", icon: PenLine },
  { href: "/progress", labelKey: "navigation.progress", icon: BarChart3 },
  { href: "/history", labelKey: "navigation.history", icon: History },
];

export const FOOTER_NAV: NavItem[] = [
  { href: "/settings", labelKey: "navigation.settings", icon: Settings },
  { href: "/#about", labelKey: "navigation.about", icon: Info },
];

export const MOBILE_NAV: NavItem[] = [
  { href: "/dashboard", labelKey: "navigation.dashboard", icon: LayoutDashboard },
  { href: "/dictionary", labelKey: "navigation.dictionary", icon: BookOpen },
  { href: "/vocabulary", labelKey: "navigation.vocabulary", icon: Library },
  { href: "/review", labelKey: "navigation.review", icon: Repeat2 },
  { href: "/progress", labelKey: "navigation.progress", icon: BarChart3 },
];
