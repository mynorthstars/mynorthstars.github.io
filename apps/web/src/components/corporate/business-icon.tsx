import { Briefcase, Landmark, Plane, ShoppingBag, type LucideIcon } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  plane: Plane,
  'shopping-bag': ShoppingBag,
  briefcase: Briefcase,
  landmark: Landmark
};

export function BusinessIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Landmark;
  return <Icon aria-hidden="true" className={className} />;
}
