import React from 'react';
import { BadgeCheck } from 'lucide-react';

interface VerifiedBadgeProps {
  verified?: boolean;
  role?: string;
  size?: 'sm' | 'md';
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  verified,
  role,
  size = 'sm',
}) => {
  if (!verified && role !== 'admin') return null;
  const cls = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <BadgeCheck
      className={`${cls} text-[#0A0A0A] fill-[#D4AF37] shrink-0`}
      aria-label={role === 'admin' ? 'Administrador verificado' : 'Cuenta verificada'}
    />
  );
};
