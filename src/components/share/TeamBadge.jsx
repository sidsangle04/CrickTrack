import React from 'react';

// Small square team mark: the logo when the team has one, otherwise initials
// on the team's own colour.
export default function TeamBadge({ team, size = 'md' }) {
  const box = size === 'lg' ? 'w-11 h-11 text-sm' : 'w-8 h-8 text-[11px]';
  const initials = (team?.short_name || team?.name || '?')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();

  if (team?.logo_url) {
    return (
      <img
        src={team.logo_url}
        alt={team.name || 'Team'}
        className={`${box} rounded-lg object-cover bg-slate-900 shrink-0`}
      />
    );
  }
  return (
    <span
      className={`${box} rounded-lg flex items-center justify-center font-bold text-white shrink-0`}
      style={{ backgroundColor: team?.primary_color || team?.color || '#374151' }}
    >
      {initials}
    </span>
  );
}