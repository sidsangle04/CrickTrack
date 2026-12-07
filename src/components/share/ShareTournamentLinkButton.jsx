import React, { useState } from 'react';
import { Share2, Check } from 'lucide-react';

// Copies the one public link that carries a whole tournament: every fixture,
// result, scorecard and the statistics page live behind it.
export default function ShareTournamentLinkButton({ tournamentId, tournamentName, className }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    // Always the published address: a link copied while the app was open on a
    // preview or temporary host stops working once that host is gone.
    const url = `https://cricktrack.com/SharedTournament?tournamentId=${tournamentId}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${tournamentName || 'Tournament'} on CrickTrack`, url });
        return;
      } catch {
        // dismissed — fall through to copying the link
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <button
      onClick={handleShare}
      className={
        className ||
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 text-xs font-semibold shrink-0'
      }
      title="Copy the full tournament link — every match opens from it"
    >
      {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
      <span className="hidden sm:inline">{copied ? 'Link copied' : 'Tournament link'}</span>
    </button>
  );
}