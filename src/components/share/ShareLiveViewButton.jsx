import React, { useState } from 'react';
import { Check, Share2 } from 'lucide-react';

export const buildLiveMatchUrl = (matchId) =>
  `${window.location.origin}/LiveMatch?matchId=${matchId}`;

// Copies (or shares) the read-only live link for a match in progress.
export default function ShareLiveViewButton({
  matchId,
  className = '',
  iconOnly = false,
  label = 'Share live view'
}) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    if (!matchId) return;
    const url = buildLiveMatchUrl(matchId);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'CrickTrack live match', url });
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
    <button type="button" onClick={share} title="Share live view" className={className}>
      {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
      {!iconOnly && <span>{copied ? 'Link copied' : label}</span>}
    </button>
  );
}