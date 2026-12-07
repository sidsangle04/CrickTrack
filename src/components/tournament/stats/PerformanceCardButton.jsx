import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { downloadPerformanceCard, performanceCardPayload } from '@/lib/performanceCard';
import { resolvePlayerPhoto } from '@/lib/playerPhoto';

// Downloads a player's shareable performance card image for one leaderboard row.
export default function PerformanceCardButton({ category, row, rank, tournamentName }) {
  const [busy, setBusy] = useState(false);

  const handleClick = async (event) => {
    event.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const photoUrl = await resolvePlayerPhoto(row);
      await downloadPerformanceCard(
        performanceCardPayload({ category, row, rank, tournamentName, photoUrl })
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Download performance card"
      className="inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/50 transition-colors"
    >
      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
    </button>
  );
}