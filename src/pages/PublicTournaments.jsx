import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Loader2, Trophy, RefreshCw } from 'lucide-react';
import PublicTournamentCard from '@/components/share/PublicTournamentCard';

const LOGO = 'https://media.base44.com/images/public/69cd6e7dda99287bd2ab65f2/c49e9414c_CrickTrackLogo.png';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
];

const Shell = ({ children }) => (
  <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
    <header className="border-b border-slate-700/50 bg-slate-900/70 backdrop-blur-xl">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <a href="https://cricktrack.com" className="flex items-center gap-2 min-w-0">
          <img src={LOGO} alt="CrickTrack" className="h-9 w-auto rounded-lg bg-white p-1 shrink-0" />
          <span className="text-base font-bold text-white tracking-tight truncate">CrickTrack</span>
        </a>
        <span className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
          Public tournaments
        </span>
      </div>
    </header>
    <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
    <footer className="max-w-5xl mx-auto px-4 pb-10">
      <a
        href="https://cricktrack.com"
        className="block rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center hover:bg-emerald-500/15 transition-colors"
      >
        <span className="block text-sm font-semibold text-emerald-400">Run your own tournament on CrickTrack</span>
        <span className="block text-xs text-slate-400 mt-1">Ball-by-ball scoring, automatic statistics and shareable scorecards</span>
      </a>
    </footer>
  </div>
);

export default function PublicTournaments() {
  const [filter, setFilter] = useState('all');

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['public-tournaments'],
    queryFn: async () => {
      const res = await base44.functions.invoke('getPublicTournaments', {});
      return res.data;
    },
    staleTime: 0,
    refetchInterval: 30000,
    refetchIntervalInBackground: true,
  });

  const tournaments = data?.tournaments || [];

  // Live tournaments first, then the ones still to be played, then the finished ones.
  const shown = useMemo(() => {
    const rank = { in_progress: 0, setup: 1, completed: 2 };
    return tournaments
      .filter((t) => (filter === 'all' ? true : t.status === filter))
      .sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3));
  }, [tournaments, filter]);

  return (
    <Shell>
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-white">Tournaments on CrickTrack</h1>
        <p className="text-sm text-slate-400 mt-1">
          Every tournament being scored on CrickTrack, live and finished. Open one to see its fixtures,
          results and full statistics.
        </p>
        <p className="text-[11px] text-slate-500 mt-1">View only · updates automatically</p>
      </div>

      <div className="flex items-center gap-1.5 mb-4">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === f.key
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            {f.label}
          </button>
        ))}
        <button
          onClick={() => refetch()}
          className="ml-auto p-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-400 hover:text-white"
          title="Refresh"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 py-14 text-center px-6">
          <Trophy className="w-8 h-8 text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-white mb-1">No tournaments here yet</h2>
          <p className="text-sm text-slate-400">
            Tournaments appear here as soon as they are created on CrickTrack.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((t) => (
            <PublicTournamentCard key={t.id} tournament={t} />
          ))}
        </div>
      )}
    </Shell>
  );
}