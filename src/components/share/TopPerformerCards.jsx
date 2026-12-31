import React from 'react';
import { Crosshair, Crown, Shield, TrendingUp } from 'lucide-react';

const fmt = (n) => (Math.round((n || 0) * 10) / 10).toFixed(1);

const Card = ({ icon: Icon, label, accent, name, team, stat, sub, empty }) => (
  <div className={`rounded-2xl border bg-slate-800/60 p-3.5 ${accent.border}`}>
    <div className="flex items-center gap-1.5 mb-2">
      <Icon className={`w-3.5 h-3.5 ${accent.text}`} />
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</span>
    </div>
    {empty ? (
      <p className="text-xs text-slate-500 py-2">No figures yet</p>
    ) : (
      <>
        <div className="text-sm font-bold text-white truncate">{name}</div>
        <div className="text-[11px] text-slate-400 truncate">{team || '—'}</div>
        <div className={`mt-2 text-xl font-black leading-none tabular-nums ${accent.text}`}>{stat}</div>
        <div className="text-[10px] text-slate-500 mt-1 truncate">{sub}</div>
      </>
    )}
  </div>
);

// The four headline awards of the tournament, each on its own card so the
// whole tournament can be read at a glance.
export default function TopPerformerCards({ batting = [], bowling = [], fielding = [], mvp = [] }) {
  const batter = [...batting].sort((a, b) => b.runs - a.runs)[0];
  const bowler = [...bowling].sort((a, b) => b.wickets - a.wickets || b.best_sort - a.best_sort)[0];
  const fielder = [...fielding].sort((a, b) => b.total - a.total)[0];
  const mvpRow = mvp[0];

  const accents = {
    amber: { border: 'border-amber-500/40', text: 'text-amber-400' },
    emerald: { border: 'border-emerald-500/30', text: 'text-emerald-400' },
    rose: { border: 'border-rose-500/30', text: 'text-rose-400' },
    cyan: { border: 'border-cyan-500/30', text: 'text-cyan-400' },
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Card
        icon={Crown}
        label="Current MVP"
        accent={accents.amber}
        empty={!mvpRow}
        name={mvpRow?.name}
        team={mvpRow?.team_name}
        stat={mvpRow ? fmt(mvpRow.total) : ''}
        sub={mvpRow ? `Rating · ${mvpRow.matches} ${mvpRow.matches === 1 ? 'match' : 'matches'}` : ''}
      />
      <Card
        icon={TrendingUp}
        label="Best batter"
        accent={accents.emerald}
        empty={!batter}
        name={batter?.name}
        team={batter?.team_name}
        stat={batter ? `${batter.runs} runs` : ''}
        sub={batter ? `${batter.innings} inn · SR ${batter.strike_rate ?? '—'} · HS ${batter.hs_text}` : ''}
      />
      <Card
        icon={Crosshair}
        label="Best bowler"
        accent={accents.rose}
        empty={!bowler}
        name={bowler?.name}
        team={bowler?.team_name}
        stat={bowler ? `${bowler.wickets} wkts` : ''}
        sub={bowler ? `Best ${bowler.best_text} · Econ ${bowler.economy ?? '—'}` : ''}
      />
      <Card
        icon={Shield}
        label="Best fielder"
        accent={accents.cyan}
        empty={!fielder || fielder.total === 0}
        name={fielder?.name}
        team={fielder?.team_name}
        stat={fielder ? `${fielder.total} dismissals` : ''}
        sub={fielder ? `${fielder.catches} ct · ${fielder.run_outs} ro · ${fielder.stumpings} st` : ''}
      />
    </div>
  );
}