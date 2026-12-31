import React, { useMemo, useState } from 'react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command';
import { ChevronsUpDown, Check } from 'lucide-react';
import { normPlayerName } from '@/lib/playerLookup';

const ROLE_LABEL = {
  batsman: 'batsman',
  bowler: 'bowler',
  all_rounder: 'all-rounder',
  wicket_keeper: 'wicket keeper'
};

// Lists people (one entry per stable player ID), never raw records. When two
// people share a name, each shows a short ID so they stay distinguishable.
export default function PlayerSearchSelect({ value, onChange, players, teamsMap, placeholder, accentClass }) {
  const [open, setOpen] = useState(false);
  const selected = players.find(p => p.id === value);

  const nameCounts = useMemo(() => {
    const counts = {};
    players.forEach(p => {
      const key = normPlayerName(p.name);
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [players]);

  const teamLabel = (p) => {
    const team = p.team || teamsMap[p.team_id];
    return team?.short_name || team?.name || 'No team';
  };
  const shortId = (p) => String(p.id || '').replace(/^PL-/, '').slice(-4);
  const isDuplicateName = (p) => (nameCounts[normPlayerName(p.name)] || 0) > 1;
  const label = (p) => `${p.name} — ${teamLabel(p)}${isDuplicateName(p) ? ` (${shortId(p)})` : ''}`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`w-full flex items-center justify-between gap-2 rounded-lg bg-slate-800 border px-3 py-2.5 text-sm transition-colors ${accentClass}`}
        >
          <span className={selected ? 'text-white font-medium truncate' : 'text-slate-500'}>
            {selected ? label(selected) : placeholder}
          </span>
          <ChevronsUpDown className="w-4 h-4 text-slate-500 shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Type a player's name to search..." />
          <CommandList>
            <CommandEmpty>No players found.</CommandEmpty>
            <CommandGroup>
              {players.map(p => (
                <CommandItem
                  key={p.id}
                  value={`${p.name} ${p.team?.name || teamsMap[p.team_id]?.name || ''} ${ROLE_LABEL[p.role] || ''} ${shortId(p)}`}
                  onSelect={() => { onChange(p.id); setOpen(false); }}
                >
                  <Check className={`w-4 h-4 mr-2 ${value === p.id ? 'opacity-100' : 'opacity-0'}`} />
                  <div className="flex-1">
                    <div className="text-sm font-medium">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      {teamLabel(p)} · {ROLE_LABEL[p.role] || p.role || 'player'}
                      {isDuplicateName(p) ? ` · ID ${shortId(p)}` : ''}
                    </div>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}