import {
  ALargeSmall,
  Bell,
  BookOpen,
  Building2,
  Bus,
  Check,
  Dog,
  ChevronRight,
  CircleHelp,
  ExternalLink,
  Footprints,
  Hand,
  Info,
  LifeBuoy,
  MapPin,
  Repeat,
  RotateCcw,
  Search,
  ShoppingBag,
  Siren,
  SkipForward,
  TrainFront,
  TrainFrontTunnel,
  TriangleAlert,
  Volume2,
  VolumeX,
  WifiLow,
  WifiOff,
  X,
  type LucideProps,
} from "lucide-react";
import type { ComponentType } from "react";

// One icon set for the whole app (lucide, 2px rounded strokes) instead of emoji,
// which render differently on every phone. Data files refer to icons by name.

const set = {
  walk: Footprints,
  train: TrainFront,
  bus: Bus,
  station: TrainFrontTunnel,
  pin: MapPin,
  search: Search,
  check: Check,
  x: X,
  external: ExternalLink,
  info: Info,
  staff: Hand,
  bell: Bell,
  warn: TriangleAlert,
  weak: WifiLow,
  offline: WifiOff,
  restart: RotateCcw,
  help: LifeBuoy,
  dog: Dog,
  book: BookOpen,
  shop: ShoppingBag,
  city: Building2,
  transfer: Repeat,
  next: ChevronRight,
  skip: SkipForward,
  sos: Siren,
  voice: Volume2,
  mute: VolumeX,
  text: ALargeSmall,
  question: CircleHelp,
} satisfies Record<string, ComponentType<LucideProps>>;

export type IconName = keyof typeof set;

export function Icon({ name, size = 20, stroke = 2.4 }: { name: IconName; size?: number; stroke?: number }) {
  const C = set[name];
  return <C size={size} strokeWidth={stroke} aria-hidden="true" focusable="false" className="ic" />;
}
