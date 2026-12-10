import {
  MoveVertical, Disc, Zap, Filter, Droplets, CircleDot,
  Cog, Battery, Car, Wrench, type LucideIcon,
} from 'lucide-react';

export type CategoryIcon = {
  icon: LucideIcon;
  color: string;      // Tailwind text color
  bg: string;         // Tailwind bg color
  border: string;     // Tailwind border color
};

const MAP: Array<{ keywords: string[]; icon: CategoryIcon }> = [
  {
    keywords: ['shock', 'suspensi', 'suspension', 'per', 'damper'],
    icon: { icon: MoveVertical, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
  },
  {
    keywords: ['rem', 'brake', 'kampas', 'cakram', 'disc', 'rotor', 'kaliper'],
    icon: { icon: Disc, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' },
  },
  {
    keywords: ['busi', 'spark', 'pengapian', 'ignition', 'coil', 'koil'],
    icon: { icon: Zap, color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200' },
  },
  {
    keywords: ['filter', 'oli', 'udara', 'air', 'bensin', 'fuel'],
    icon: { icon: Filter, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
  },
  {
    keywords: ['oli', 'oil', 'cairan', 'fluid', 'pelumas', 'lubricant'],
    icon: { icon: Droplets, color: 'text-cyan-600', bg: 'bg-cyan-50', border: 'border-cyan-200' },
  },
  {
    keywords: ['ban', 'tire', 'velg', 'wheel', 'rim'],
    icon: { icon: CircleDot, color: 'text-gray-600', bg: 'bg-gray-50', border: 'border-gray-200' },
  },
  {
    keywords: ['mesin', 'engine', 'piston', 'cylinder', 'blok'],
    icon: { icon: Cog, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' },
  },
  {
    keywords: ['listrik', 'aki', 'baterai', 'battery', 'alternator', 'starter', 'kabel'],
    icon: { icon: Battery, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
  },
  {
    keywords: ['body', 'eksterior', 'bumper', 'spion', 'lampu', 'headlamp', 'tail'],
    icon: { icon: Car, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' },
  },
];

const DEFAULT: CategoryIcon = {
  icon: Wrench,
  color: 'text-slate-600',
  bg: 'bg-slate-50',
  border: 'border-slate-200',
};

export function getCategoryIcon(name: string | null | undefined): CategoryIcon {
  if (!name) return DEFAULT;
  const lower = name.toLowerCase();
  for (const entry of MAP) {
    if (entry.keywords.some((k) => lower.includes(k))) return entry.icon;
  }
  return DEFAULT;
}