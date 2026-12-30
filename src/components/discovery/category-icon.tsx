import {
  Book,
  BookMarked,
  BookOpen,
  CalendarCheck,
  Compass,
  Feather,
  Gamepad2,
  Globe,
  Layers,
  Library,
  MessageSquare,
  Monitor,
  Palette,
  ScrollText,
  Smartphone,
  Sparkles,
  Swords,
  Tv,
  Users,
  Wrench,
} from "lucide-react";
import type { ComponentType } from "react";
import type { DirectoryCategory } from "@/types/directory";

const CATEGORY_ICON_MAP: Record<
  DirectoryCategory["iconKey"],
  ComponentType<{ className?: string }>
> = {
  tv: Tv,
  compass: Compass,
  bookOpen: BookOpen,
  bookMarked: BookMarked,
  scrollText: ScrollText,
  library: Library,
  feather: Feather,
  book: Book,
  monitor: Monitor,
  smartphone: Smartphone,
  globe: Globe,
  swords: Swords,
  sparkles: Sparkles,
  users: Users,
  gamepad2: Gamepad2,
  layers: Layers,
  messageSquare: MessageSquare,
  palette: Palette,
  calendarCheck: CalendarCheck,
  wrench: Wrench,
};

export function CategoryIcon({
  iconKey,
  className = "h-5 w-5",
}: {
  iconKey: DirectoryCategory["iconKey"];
  className?: string;
}) {
  const Icon = CATEGORY_ICON_MAP[iconKey];
  return <Icon className={className} aria-hidden="true" />;
}
