import React from 'react';

// The league table as the tournament window shows it, without any editing
// control. Same columns, same order, same net-run-rate formatting.
export default function PublicStandings({ standings = [], teamsMap = {}, qualifyPlaces = 4 }) {
  const k = Math.max(1, qualifyPlaces || 1);

  return (
    <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-white">League standings</span>
        <span className="text-[11px] text-slate-500">Points table</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs min-w-[520px]">
          <thead>
            <tr className="text-slate-400 border-b border-slate-700/50">
              <th className="text-left px-3 py-2 font-medium">#</th>
              <th className="text-left px-3 py-2 font-medium">Team</th>
              <th className="text-center px-2 py-2 font-medium">P</th>
              <th className="text-center px-2 py-2 font-medium">W</th>
              <th className="text-center px-2 py-2 font-medium">L</th>
              <th className="text-center px-2 py-2 font-medium">NR</th>
              <th className="text-center px-2 py-2 font-medium">NRR</th>
              <th className="text-center px-3 py-2 font-medium text-white">Pts</th>
            </tr>
          </thead>
          <tbody>
            {standings.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center text-slate-500 py-8">No fixtures yet</td>
              </tr>
            ) : (
              standings.map((s, i) => {
                const team = teamsMap[s.id];
                const qualifies = i < k;
                return (
                  <tr key={s.id} className={`border-b border-slate-700/30 ${qualifies ? 'bg-emerald-500/5' : ''}`}>
                    <td className="px-3 py-2.5 text-slate-500">{i + 1}</td>
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                          style={{ backgroundColor: team?.primary_color || '#374151' }}
                        >
                          {team?.short_name?.charAt(0) || '?'}
                        </span>
                        <span className="text-white font-medium truncate">{team?.name || 'Team'}</span>
                        {qualifies && <span className="text-[10px] text-emerald-400 shrink-0">Q</span>}
                      </span>
                    </td>
                    <td className="text-center px-2 py-2.5 text-slate-300 tabular-nums">{s.p}</td>
                    <td className="text-center px-2 py-2.5 text-emerald-400 tabular-nums">{s.w}</td>
                    <td className="text-center px-2 py-2.5 text-slate-300 tabular-nums">{s.l}</td>
                    <td className="text-center px-2 py-2.5 text-slate-300 tabular-nums">{s.nr}</td>
                    <td className="text-center px-2 py-2.5 text-slate-300 font-mono">
                      {s.nrr === null || s.nrr === undefined
                        ? '—'
                        : `${s.nrr >= 0 ? '+' : ''}${s.nrr.toFixed(3)}`}
                    </td>
                    <td className="text-center px-3 py-2.5 text-white font-bold tabular-nums">{s.pts}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-2 text-[10px] text-slate-500 border-t border-slate-700/50">
        Top {k} qualify · Win = 2 pts · Tie / no result = 1 pt each
      </div>
    </div>
  );
}