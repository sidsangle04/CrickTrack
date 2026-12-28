import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { ArrowLeft, Loader2, Radio, ShieldCheck } from 'lucide-react';
import { useGroundShape } from '@/lib/GroundShapeContext';
import AssistantChat from '@/components/assistant/AssistantChat';
import MatchPicker from '@/components/commentary/MatchPicker';

const AGENT = 'live_commentator';
const LIVE_STATUSES = ['live', 'innings_break', 'super_over'];

const SUGGESTIONS = [
  'Commentate the latest over ball by ball',
  'Give me a deep analysis of the match so far',
  'Who has the edge right now, and why?',
  'Break down the bowling and key matchups',
  'Summarise the key stats and turning points',
];

const normaliseList = (res) => {
  if (Array.isArray(res)) return res;
  return res?.conversations || res?.items || [];
};

export default function LiveCommentary() {
  const { mode } = useGroundShape();
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [loadingConv, setLoadingConv] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showPicker, setShowPicker] = useState(true);
  const activeRef = useRef(null);

  const { data: matches = [], isLoading: matchesLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => base44.entities.Match.list('-created_date', 50),
  });

  const { data: teams = [] } = useQuery({
    queryKey: ['teams'],
    queryFn: () => base44.entities.Team.list(),
  });

  const matchIds = matches.map((m) => m.id);
  const { data: inningsPage } = useQuery({
    queryKey: ['match-innings', matchIds.join(',')],
    queryFn: () => base44.entities.Innings.filter({ match_id: { $in: matchIds } }, { limit: 300 }),
    enabled: matchIds.length > 0,
  });
  const innings = inningsPage?.items || [];

  const { data: conversationsRes, refetch: refetchConversations } = useQuery({
    queryKey: ['commentary-conversations'],
    queryFn: () => base44.agents.listConversations({ agent_name: AGENT }),
  });
  const conversations = normaliseList(conversationsRes);

  const teamsMap = teams.reduce((acc, t) => ({ ...acc, [t.id]: t }), {});

  const filteredMatches = matches
    .filter((m) => (m.ground_mode || 'turf') === mode)
    .sort((a, b) => {
      const aLive = LIVE_STATUSES.includes(a.status) ? 0 : 1;
      const bLive = LIVE_STATUSES.includes(b.status) ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;
      return new Date(b.created_date || 0) - new Date(a.created_date || 0);
    });

  // Live updates for the open conversation.
  useEffect(() => {
    if (!activeId) return undefined;
    const unsubscribe = base44.agents.subscribeToConversation(activeId, (data) => {
      if (!data?.messages) return;
      setConversation((prev) => ({ ...(prev || {}), ...data, messages: data.messages }));
      const last = data.messages[data.messages.length - 1];
      if (last?.role === 'assistant') setSending(false);
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [activeId]);

  const openConversation = useCallback(async (id) => {
    setActiveId(id);
    activeRef.current = id;
    setConversation(null);
    setLoadingConv(true);
    setError('');
    try {
      const conv = await base44.agents.getConversation(id);
      if (activeRef.current === id) setConversation(conv);
    } catch {
      if (activeRef.current === id) setError('Could not load this conversation. Try again.');
    } finally {
      if (activeRef.current === id) setLoadingConv(false);
    }
  }, []);

  const selectMatch = async (match) => {
    setSelectedMatch(match);
    setShowPicker(false);
    setError('');
    const existing = conversations.find((c) => c.metadata?.match_id === match.id);
    if (existing) {
      await openConversation(existing.id);
    } else {
      activeRef.current = null;
      setActiveId(null);
      setConversation(null);
      setSending(false);
    }
  };

  const matchLabel = (match) => {
    if (!match) return '';
    const t1 = teamsMap[match.team1_id]?.name || 'Team 1';
    const t2 = teamsMap[match.team2_id]?.name || 'Team 2';
    return `${t1} vs ${t2}`;
  };

  const handleSend = async (content) => {
    if (sending || !selectedMatch) return;
    setSending(true);
    setError('');
    const match = selectedMatch;
    try {
      let conv = conversation;
      const isFirst = !conv;
      if (!conv) {
        conv = await base44.agents.createConversation({
          agent_name: AGENT,
          metadata: {
            name: matchLabel(match),
            description: `Live commentary · ${match.venue || 'Match'}`,
            match_id: match.id,
          },
        });
        activeRef.current = conv.id;
        setActiveId(conv.id);
        setConversation(conv);
      }
      const text = isFirst
        ? `Match ID: ${match.id} — ${matchLabel(match)}.\n\n${content}`
        : content;
      setConversation((prev) => ({
        ...(prev || conv),
        messages: [...(prev?.messages || conv?.messages || []), { role: 'user', content: text }],
      }));
      await base44.agents.addMessage(conv, { role: 'user', content: text });
      refetchConversations();
    } catch {
      setSending(false);
      setError('Message could not be sent. Check your connection and try again.');
    }
  };

  const messages = conversation?.messages || [];
  const chatOpen = !!selectedMatch && !showPicker;

  return (
    <div className="rounded-2xl border border-slate-700/50 bg-slate-900/60 overflow-hidden flex flex-col h-[calc(100dvh-13rem)] md:h-[calc(100vh-11rem)] min-h-[480px]">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 border-b border-slate-700/50 bg-slate-900/80">
        <div className="flex items-center gap-2 min-w-0">
          {chatOpen && (
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className="md:hidden p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              aria-label="Back to match list"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/40 flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5 text-red-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-white truncate">Live Commentary</h1>
            <p className="flex items-center gap-1 text-[11px] text-slate-400 truncate">
              <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
              Ball-by-ball commentary and deep match analysis · read-only
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 flex">
        <aside
          className={`${
            showPicker ? 'flex' : 'hidden'
          } md:flex flex-col w-full md:w-72 shrink-0 border-r border-slate-700/50 bg-slate-900/40`}
        >
          <div className="px-3.5 py-2.5 border-b border-slate-700/50 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Choose a match
          </div>
          <div className="flex-1 min-h-0">
            <MatchPicker
              matches={filteredMatches}
              teamsMap={teamsMap}
              innings={innings}
              loading={matchesLoading}
              activeMatchId={selectedMatch?.id}
              onSelect={selectMatch}
            />
          </div>
        </aside>

        <section
          className={`${
            showPicker ? 'hidden md:flex' : 'flex'
          } flex-1 min-w-0 flex-col`}
        >
          {!selectedMatch ? (
            <div className="flex-1 flex items-center justify-center px-6 text-center">
              <div>
                <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-red-500/15 border border-red-500/40 flex items-center justify-center">
                  <Radio className="w-7 h-7 text-red-400" />
                </div>
                <h2 className="text-lg font-bold text-white mb-1">Pick a match to start</h2>
                <p className="text-sm text-slate-400 max-w-sm">
                  Choose an ongoing match on the left for live ball-by-ball commentary, or a completed one for a full match report and deep stats.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="px-3 sm:px-4 py-2.5 border-b border-slate-700/50 bg-slate-900/50 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{matchLabel(selectedMatch)}</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {selectedMatch.venue || 'Venue TBD'}
                    {LIVE_STATUSES.includes(selectedMatch.status) ? ' · live' : selectedMatch.status === 'completed' ? ' · completed' : ''}
                  </p>
                </div>
              </div>
              {loadingConv ? (
                <div className="flex-1 flex items-center justify-center gap-2 text-sm text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading conversation...
                </div>
              ) : messages.length === 0 ? (
                <div className="flex-1 overflow-y-auto px-4 py-6">
                  <div className="max-w-xl mx-auto">
                    <p className="text-sm text-slate-300 mb-1">
                      Ask for commentary on the latest over, or a deep analysis of the match.
                    </p>
                    <p className="text-xs text-slate-500 mb-4">
                      Every answer is built from this match's recorded innings, deliveries and player stats.
                    </p>
                    <div className="space-y-2">
                      {SUGGESTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => handleSend(q)}
                          className="w-full text-left text-sm text-slate-300 hover:text-white rounded-xl border border-slate-700/60 hover:border-emerald-500/40 bg-slate-800/40 px-3.5 py-3 transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <AssistantChat
                  messages={messages}
                  sending={sending}
                  onSend={handleSend}
                  error={error}
                  suggestions={SUGGESTIONS}
                  onSuggestion={handleSend}
                />
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}