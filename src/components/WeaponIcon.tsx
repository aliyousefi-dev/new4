import React from 'react';
import { WeaponDef } from '../game/types';

interface WeaponIconProps {
  weaponType: WeaponDef['weaponType'];
  accentColor: string;
  className?: string;
}

export const WeaponIcon: React.FC<WeaponIconProps> = ({ weaponType, accentColor, className = 'w-7 h-7' }) => {
  const cls = `pixelated ${className}`;
  switch (weaponType) {
    case 'shield':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="3" y="2" width="10" height="2" fill={accentColor} />
          <rect x="2" y="4" width="12" height="5" fill={accentColor} />
          <rect x="3" y="9" width="10" height="2" fill={accentColor} />
          <rect x="5" y="11" width="6" height="2" fill={accentColor} />
          <rect x="7" y="13" width="2" height="2" fill={accentColor} />
          <rect x="4" y="3" width="8" height="6" fill="#1e293b" />
          <rect x="5" y="9" width="6" height="2" fill="#1e293b" />
          <rect x="7" y="4" width="2" height="8" fill="#fde047" />
          <rect x="5" y="6" width="6" height="2" fill="#fde047" />
          <rect x="4" y="3" width="2" height="2" fill="#f8fafc" fillOpacity="0.45" />
        </svg>
      );
    case 'staff':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="12" width="2" height="2" fill="#78350f" />
          <rect x="4" y="10" width="2" height="2" fill="#92400e" />
          <rect x="6" y="8" width="2" height="2" fill="#78350f" />
          <rect x="8" y="6" width="2" height="2" fill="#92400e" />
          <rect x="10" y="3" width="4" height="4" fill={accentColor} />
          <rect x="11" y="2" width="2" height="1" fill="#e0f2fe" />
          <rect x="9" y="4" width="1" height="2" fill="#e0f2fe" />
          <rect x="14" y="4" width="1" height="2" fill="#e0f2fe" />
          <rect x="11" y="4" width="2" height="2" fill="#ffffff" />
        </svg>
      );
    case 'katana':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="12" width="2" height="2" fill="#78350f" />
          <rect x="3" y="11" width="2" height="2" fill="#92400e" />
          <rect x="4" y="9" width="2" height="1" fill="#d4af37" />
          <rect x="6" y="11" width="1" height="2" fill="#d4af37" />
          <rect x="5" y="9" width="2" height="2" fill={accentColor} />
          <rect x="7" y="7" width="2" height="2" fill={accentColor} />
          <rect x="9" y="5" width="2" height="2" fill={accentColor} />
          <rect x="11" y="3" width="2" height="2" fill={accentColor} />
          <rect x="13" y="2" width="1" height="2" fill="#f8fafc" />
          <rect x="6" y="8" width="1" height="1" fill="#f8fafc" />
          <rect x="8" y="6" width="1" height="1" fill="#f8fafc" />
          <rect x="10" y="4" width="1" height="1" fill="#f8fafc" />
          <rect x="12" y="3" width="1" height="1" fill="#f8fafc" />
        </svg>
      );
    case 'halberd':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="12" width="2" height="2" fill="#475569" />
          <rect x="4" y="10" width="2" height="2" fill="#64748b" />
          <rect x="6" y="8" width="2" height="2" fill="#475569" />
          <rect x="8" y="6" width="2" height="2" fill="#64748b" />
          <rect x="10" y="4" width="2" height="2" fill="#94a3b8" />
          <rect x="12" y="2" width="2" height="2" fill="#f8fafc" />
          <rect x="9" y="3" width="3" height="2" fill={accentColor} />
          <rect x="11" y="6" width="3" height="3" fill={accentColor} />
          <rect x="13" y="6" width="1" height="2" fill="#f8fafc" />
        </svg>
      );
    case 'rapier':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="12" width="2" height="2" fill="#78350f" />
          <rect x="3" y="10" width="3" height="3" fill="#d4af37" />
          <rect x="4" y="11" width="1" height="1" fill="#090b10" />
          <rect x="6" y="9" width="2" height="1" fill={accentColor} />
          <rect x="7" y="8" width="2" height="1" fill="#f8fafc" />
          <rect x="8" y="7" width="2" height="1" fill={accentColor} />
          <rect x="9" y="6" width="2" height="1" fill="#f8fafc" />
          <rect x="10" y="5" width="2" height="1" fill={accentColor} />
          <rect x="11" y="4" width="2" height="1" fill="#f8fafc" />
          <rect x="12" y="3" width="2" height="1" fill="#f8fafc" />
        </svg>
      );
    case 'curved_sword':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="12" width="2" height="2" fill="#475569" />
          <rect x="4" y="10" width="2" height="2" fill="#d4af37" />
          <rect x="5" y="8" width="2" height="3" fill={accentColor} />
          <rect x="6" y="6" width="3" height="3" fill={accentColor} />
          <rect x="8" y="4" width="3" height="3" fill={accentColor} />
          <rect x="11" y="3" width="3" height="2" fill="#f8fafc" />
          <rect x="6" y="6" width="1" height="2" fill="#f8fafc" />
          <rect x="8" y="4" width="2" height="1" fill="#f8fafc" />
        </svg>
      );
    case 'dagger':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="3" y="11" width="2" height="2" fill="#78350f" />
          <rect x="4" y="10" width="2" height="2" fill="#92400e" />
          <rect x="4" y="8" width="2" height="2" fill="#d4af37" />
          <rect x="6" y="10" width="2" height="2" fill="#d4af37" />
          <rect x="6" y="8" width="2" height="2" fill={accentColor} />
          <rect x="7" y="7" width="3" height="2" fill={accentColor} />
          <rect x="9" y="5" width="3" height="2" fill="#e2e8f0" />
          <rect x="11" y="4" width="2" height="2" fill="#f8fafc" />
        </svg>
      );
    case 'bow':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          {/* Bowstring */}
          <rect x="4" y="2" width="1" height="12" fill="#cbd5e1" />
          {/* Wooden bow stave */}
          <rect x="4" y="2" width="2" height="1" fill="#a16207" />
          <rect x="6" y="3" width="2" height="2" fill="#b45309" />
          <rect x="7" y="5" width="2" height="6" fill="#92400e" />
          <rect x="8" y="6" width="1" height="4" fill={accentColor} />
          <rect x="6" y="11" width="2" height="2" fill="#b45309" />
          <rect x="4" y="13" width="2" height="1" fill="#a16207" />
          {/* Knocked pixel arrow */}
          <rect x="2" y="7" width="2" height="2" fill={accentColor} />
          <rect x="4" y="7" width="8" height="2" fill="#d97706" />
          <rect x="11" y="6" width="2" height="4" fill={accentColor} />
          <rect x="12" y="7" width="3" height="2" fill="#f8fafc" />
        </svg>
      );
    case 'claws':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="11" width="7" height="3" fill="#475569" />
          <rect x="3" y="12" width="5" height="1" fill="#94a3b8" />
          <rect x="3" y="9" width="2" height="2" fill={accentColor} />
          <rect x="4" y="6" width="2" height="3" fill={accentColor} />
          <rect x="5" y="4" width="1" height="2" fill="#f8fafc" />
          <rect x="6" y="8" width="2" height="3" fill="#e2e8f0" />
          <rect x="7" y="5" width="2" height="3" fill="#f8fafc" />
          <rect x="8" y="3" width="1" height="2" fill="#ffffff" />
          <rect x="9" y="8" width="2" height="3" fill={accentColor} />
          <rect x="10" y="6" width="2" height="2" fill={accentColor} />
          <rect x="11" y="4" width="2" height="2" fill="#f8fafc" />
        </svg>
      );
    case 'seal':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="5" y="2" width="6" height="2" fill={accentColor} />
          <rect x="3" y="4" width="2" height="8" fill={accentColor} />
          <rect x="11" y="4" width="2" height="8" fill={accentColor} />
          <rect x="5" y="12" width="6" height="2" fill={accentColor} />
          <rect x="7" y="3" width="2" height="10" fill="#fde047" />
          <rect x="4" y="7" width="8" height="2" fill="#fde047" />
          <rect x="7" y="7" width="2" height="2" fill="#ffffff" />
        </svg>
      );
    case 'hammer':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="12" width="2" height="2" fill="#78350f" />
          <rect x="4" y="10" width="2" height="2" fill="#92400e" />
          <rect x="6" y="8" width="2" height="2" fill="#78350f" />
          <rect x="8" y="6" width="2" height="2" fill="#92400e" />
          <rect x="8" y="2" width="6" height="5" fill={accentColor} />
          <rect x="9" y="3" width="4" height="2" fill="#f8fafc" fillOpacity="0.55" />
          <rect x="7" y="3" width="1" height="3" fill="#cbd5e1" />
          <rect x="14" y="3" width="1" height="3" fill="#cbd5e1" />
        </svg>
      );
    case 'colossal':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="12" width="2" height="2" fill="#78350f" />
          <rect x="3" y="10" width="2" height="2" fill="#d4af37" />
          <rect x="5" y="11" width="2" height="2" fill="#d4af37" />
          <rect x="5" y="8" width="3" height="3" fill={accentColor} />
          <rect x="7" y="6" width="3" height="3" fill={accentColor} />
          <rect x="9" y="4" width="3" height="3" fill={accentColor} />
          <rect x="11" y="2" width="3" height="3" fill={accentColor} />
          <rect x="6" y="8" width="1" height="1" fill="#fde047" />
          <rect x="8" y="6" width="1" height="1" fill="#fde047" />
          <rect x="10" y="4" width="1" height="1" fill="#f8fafc" />
          <rect x="12" y="2" width="2" height="2" fill="#f8fafc" />
        </svg>
      );
    case 'greatsword':
    default:
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={cls} aria-hidden="true">
          <rect x="2" y="12" width="2" height="2" fill="#78350f" />
          <rect x="3" y="10" width="2" height="2" fill="#d4af37" />
          <rect x="5" y="11" width="2" height="1" fill="#d4af37" />
          <rect x="5" y="9" width="2" height="2" fill={accentColor} />
          <rect x="7" y="7" width="2" height="2" fill={accentColor} />
          <rect x="9" y="5" width="2" height="2" fill={accentColor} />
          <rect x="11" y="3" width="2" height="2" fill={accentColor} />
          <rect x="12" y="2" width="2" height="2" fill="#f8fafc" />
          <rect x="6" y="8" width="1" height="1" fill="#f8fafc" />
          <rect x="8" y="6" width="1" height="1" fill="#f8fafc" />
          <rect x="10" y="4" width="1" height="1" fill="#f8fafc" />
        </svg>
      );
  }
};
