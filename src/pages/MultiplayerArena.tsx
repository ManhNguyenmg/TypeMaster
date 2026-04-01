import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { Trophy, Users, Play, ArrowLeft, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import wordLists from "../constants/wordLists.json";

interface Match {
  id: string;
  creator_id: string;
  joiner_id: string | null;
  status: 'waiting' | 'starting' | 'playing' | 'finished';
  text_to_type: string;
  created_at: string;
  creator?: { username: string };
  joiner?: { username: string };
}

interface PlayerProgress {
  id: string;
  username: string;
  progress: number;
  wpm: number;
  finished: boolean;
}

export const MultiplayerArena: React.FC = () => {
  const { user } = useAuth();
  const [matches, setMatches] = useState<Match[]>([]);
  const [currentMatch, setCurrentMatch] = useState<Match | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  // Live race states
  const [myProgress, setMyProgress] = useState<PlayerProgress | null>(null);
  const [opponentProgress, setOpponentProgress] = useState<PlayerProgress | null>(null);
  const channelRef = useRef<any>(null);

  // Typing states matches TypingTest structure conceptually
  const [words, setWords] = useState<string[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentInput, setCurrentInput] = useState("");
  const [correctWords, setCorrectWords] = useState<boolean[]>([]);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [wrongKeystrokes, setWrongKeystrokes] = useState(0);

  const wordsContainerRef = useRef<HTMLDivElement>(null);
  const currentWordRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch waiting matches
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    const fetchMatches = async () => {
      const { data, error } = await supabase
        .from('matches')
        .select('*, creator:profiles!matches_creator_id_fkey(username), joiner:profiles!matches_joiner_id_fkey(username)')
        .in('status', ['waiting', 'starting', 'playing'])
        .order('created_at', { ascending: false });

      if (data) setMatches(data as Match[]);
      setIsLoading(false);
    };

    fetchMatches();

    const subscription = supabase
      .channel('public:matches')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, payload => {
        fetchMatches();
        
        // Update current match if we are in it
        if (currentMatch && payload.new && payload.new.id === currentMatch.id) {
          if (payload.eventType === 'DELETE') {
            leaveMatchState();
          } else {
            setCurrentMatch(prev => prev ? { ...prev, ...payload.new } as Match : null);
          }
        }
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user, currentMatch?.id]);

  // Setup broadcast channel when in a match
  useEffect(() => {
    if (!currentMatch || !user) return;

    // Set initial text
    const matchWords = currentMatch.text_to_type.split(' ');
    setWords(matchWords);
    setCorrectWords(new Array(matchWords.length).fill(false));

    // Initialize my progress
    const isCreator = currentMatch.creator_id === user.id;
    const myName = isCreator ? currentMatch.creator?.username : currentMatch.joiner?.username;
    
    setMyProgress({
      id: user.id,
      username: myName || user.username || 'Player',
      progress: 0,
      wpm: 0,
      finished: false
    });

    // Setup WebSocket Broadcast
    const channel = supabase.channel(`match_${currentMatch.id}`, {
      config: {
        broadcast: { self: false }
      }
    });

    channel
      .on('broadcast', { event: 'progress_update' }, (payload) => {
        if (payload.payload.id !== user.id) {
          setOpponentProgress(payload.payload);
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          // Send initial state
          channel.send({
            type: 'broadcast',
            event: 'progress_update',
            payload: {
              id: user.id,
              username: myName || user.username || 'Player',
              progress: 0,
              wpm: 0,
              finished: false
            }
          });
        }
      });

    channelRef.current = channel;

    return () => {
      channel.unsubscribe();
      channelRef.current = null;
    };
  }, [currentMatch?.id, user]);

  // Handle typing input
  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isFinished || currentMatch?.status !== 'playing' || !startTime) return;

    const value = e.target.value;
    const currentWord = words[currentWordIndex];

    if (value.endsWith(' ')) {
      const typedWord = value.trim();
      if (typedWord === '') {
        setCurrentInput("");
        return;
      }

      const isCorrect = typedWord === currentWord;
      
      if (isCorrect) {
        setCorrectKeystrokes(prev => prev + currentWord.length + 1);
      } else {
        setWrongKeystrokes(prev => prev + typedWord.length + 1);
      }

      const newCorrectWords = [...correctWords];
      newCorrectWords[currentWordIndex] = isCorrect;
      setCorrectWords(newCorrectWords);
      
      setCurrentWordIndex(prev => prev + 1);
      setCurrentInput("");

      // Automatically scroll (10FF exact behavior: top line is always the active typing line)
      if (currentWordRef.current && wordsContainerRef.current) {
        const container = wordsContainerRef.current;
        const wordElement = currentWordRef.current;
        if (wordElement.offsetTop > 10) {
          container.scrollTop = wordElement.offsetTop;
        } else {
          container.scrollTop = 0;
        }
      }

      const progressRaw = ((currentWordIndex + 1) / words.length) * 100;
      
      const timeElapsed = (performance.now() - startTime) / 1000 / 60;
      const penalty = wrongKeystrokes;
      const currentWpm = Math.max(0, Math.round(((correctKeystrokes + currentWord.length + 1) - penalty) / 5 / timeElapsed));

      const updatedProgress = {
        ...myProgress!,
        progress: progressRaw,
        wpm: currentWpm,
        finished: currentWordIndex + 1 === words.length
      };

      setMyProgress(updatedProgress);
      channelRef.current?.send({
        type: 'broadcast',
        event: 'progress_update',
        payload: updatedProgress
      });

      if (currentWordIndex + 1 === words.length) {
        finishMatch(currentWpm);
      }
    } else {
      setCurrentInput(value);
    }
  };

  const finishMatch = async (finalWpm: number) => {
    setIsFinished(true);
    if (!currentMatch) return;
    
    // Attempt to end match if we are the first to finish and status is still playing
    try {
      await supabase
        .from('matches')
        .update({ status: 'finished' })
        .eq('id', currentMatch.id)
        .eq('status', 'playing');
    } catch (e) {
      console.error(e);
    }
  };

  // Actions
  const createMatch = async () => {
    if (!user) return;
    setIsCreating(true);
    try {
      const languageList = (wordLists as any)["English"] || wordLists.English;
      const shuffled = [...languageList].sort(() => 0.5 - Math.random());
      const matchText = shuffled.slice(0, 20).join(' ');

      const { data, error } = await supabase
        .from('matches')
        .insert({
          creator_id: user.id,
          text_to_type: matchText,
          status: 'waiting'
        })
        .select('*, creator:profiles!matches_creator_id_fkey(username)')
        .single();
        
      if (error) throw error;
      if (data) setCurrentMatch(data as Match);
    } catch (error) {
      console.error("Error creating match:", error);
    } finally {
      setIsCreating(false);
    }
  };

  const joinMatch = async (matchId: string) => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('matches')
        .update({ joiner_id: user.id })
        .eq('id', matchId)
        .eq('status', 'waiting')
        .select('*, creator:profiles!matches_creator_id_fkey(username), joiner:profiles!matches_joiner_id_fkey(username)')
        .single();

      if (error) throw error;
      if (data) setCurrentMatch(data as Match);
    } catch (error) {
      console.error("Error joining match:", error);
    }
  };

  const leaveMatchState = () => {
    setCurrentMatch(null);
    setMyProgress(null);
    setOpponentProgress(null);
    setCurrentWordIndex(0);
    setCurrentInput("");
    setIsFinished(false);
    setStartTime(null);
  };

  const leaveMatch = async () => {
    if (!currentMatch || !user) return;
    
    try {
      if (currentMatch.creator_id === user.id && currentMatch.status === 'waiting') {
        await supabase.from('matches').delete().eq('id', currentMatch.id);
      }
    } catch (e) {
      console.error(e);
    }
    leaveMatchState();
  };

  const startMatch = async () => {
    if (!currentMatch || currentMatch.creator_id !== user?.id) return;
    try {
      await supabase
        .from('matches')
        .update({ status: 'playing' })
        .eq('id', currentMatch.id);
    } catch (error) {
      console.error("Error starting match:", error);
    }
  };

  useEffect(() => {
    if (currentMatch?.status === 'playing' && !startTime) {
      setStartTime(performance.now());
      inputRef.current?.focus();
    }
  }, [currentMatch?.status, startTime]);

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Trophy className="w-16 h-16 text-primary mb-4 opacity-50" />
        <h2 className="text-2xl font-black text-ocean-text mb-2">Đăng nhập để Đua Tốc Độ</h2>
        <p className="text-ocean-muted mb-6">Tham gia các trận đấu thời gian thực với người chơi khác.</p>
      </div>
    );
  }

  if (currentMatch) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-5xl mx-auto"
      >
        <div className="flex items-center justify-between mb-8">
          <button 
            onClick={leaveMatch}
            className="flex items-center gap-2 text-ocean-muted hover:text-ocean-text transition-colors font-bold"
          >
            <ArrowLeft className="w-5 h-5" />
            Rời Phòng
          </button>
          <div className="flex items-center gap-3 bg-ocean-surface px-4 py-2 rounded-xl border border-black/5 shadow-sm">
            <div className={`w-3 h-3 rounded-full ${currentMatch.status === 'waiting' ? 'bg-amber-400 animate-pulse' : 'bg-ocean-green'}`}></div>
            <span className="font-bold text-ocean-text uppercase tracking-widest text-xs">
              {currentMatch.status === 'waiting' ? 'Đang chờ đối thủ' : currentMatch.status === 'playing' ? 'Đang đua' : 'Đã kết thúc'}
            </span>
          </div>
        </div>

        <div className="bg-ocean-surface rounded-3xl p-8 shadow-sm border border-black/5 mb-8">
          <h2 className="text-2xl font-black text-ocean-text mb-6 flex items-center gap-3">
            <Users className="w-6 h-6 text-primary" />
            Tay đua
          </h2>
          
          <div className="space-y-4">
            {myProgress && (
              <div className="flex items-center gap-4 bg-ocean-card p-4 rounded-2xl border border-black/5">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${myProgress.id}`} alt="Me" className="w-12 h-12 rounded-full border border-black/5" />
                <div className="flex-1">
                  <div className="flex justify-between mb-2">
                    <span className="font-bold text-ocean-text">{myProgress.username} (Bạn)</span>
                    <span className="font-bold text-primary">{myProgress.wpm} WPM</span>
                  </div>
                  <div className="h-3 bg-ocean-bg rounded-full overflow-hidden">
                    <div className="h-full bg-primary transition-all duration-300 rounded-full" style={{ width: `${Math.min(100, myProgress.progress)}%` }}></div>
                  </div>
                </div>
              </div>
            )}
            
            {opponentProgress ? (
              <div className="flex items-center gap-4 bg-ocean-card p-4 rounded-2xl border border-black/5">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${opponentProgress.id}`} alt="Opponent" className="w-12 h-12 rounded-full border border-black/5" />
                <div className="flex-1">
                  <div className="flex justify-between mb-2">
                    <span className="font-bold text-ocean-text">{opponentProgress.username}</span>
                    <span className="font-bold text-ocean-muted">{opponentProgress.wpm} WPM</span>
                  </div>
                  <div className="h-3 bg-ocean-bg rounded-full overflow-hidden">
                    <div className="h-full bg-ocean-muted transition-all duration-300 rounded-full" style={{ width: `${Math.min(100, opponentProgress.progress)}%` }}></div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4 bg-ocean-card p-4 rounded-2xl border border-black/5 opacity-50">
                <div className="w-12 h-12 rounded-full border border-dashed border-ocean-muted flex items-center justify-center">?</div>
                <div className="flex-1">
                  <div className="font-bold text-ocean-muted mb-2">Đang đợi đối thủ...</div>
                </div>
              </div>
            )}
          </div>

          {currentMatch.status === 'waiting' && currentMatch.creator_id === user?.id && currentMatch.joiner_id && (
            <button 
              onClick={startMatch}
              className="w-full mt-8 bg-primary text-white font-bold py-4 rounded-xl shadow-md hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5" />
              Bắt Đầu Đua
            </button>
          )}
        </div>

        {(currentMatch.status === 'playing' || currentMatch.status === 'finished') && (
          <div className="bg-ocean-surface p-6 rounded-2xl border border-black/5 relative overflow-hidden mb-6">
            <div 
              ref={wordsContainerRef}
              className="h-[76px] overflow-hidden w-full select-none relative"
              style={{ fontSize: '24px', lineHeight: '38px', fontFamily: '"Open Sans", "Inter", system-ui, sans-serif', letterSpacing: '0.02em' }}
            >
              {words.map((word, index) => {
                const isCurrent = index === currentWordIndex;
                if (isCurrent) {
                  return (
                    <span key={index} ref={currentWordRef} className="inline-block relative rounded" style={{ padding: '0 6px', margin: '0 2px', backgroundColor: '#e2e2e2' }}>
                      {word.split('').map((char, charIdx) => {
                        let charStyle: React.CSSProperties = { color: '#333' };
                        if (charIdx < currentInput.length) {
                          if (currentInput[charIdx] !== char) {
                            charStyle = { color: '#dc3545', backgroundColor: 'rgba(220,53,69,0.12)', borderRadius: '2px' };
                          }
                          // Correct chars stay BLACK — no dimming (10FF standard)
                        }
                        return <span key={charIdx} style={charStyle}>{char}</span>;
                      })}
                    </span>
                  );
                }
                
                if (index < currentWordIndex) {
                  if (correctWords[index]) {
                    return (
                      <span key={index} className="inline-block" style={{ padding: '0 6px', margin: '0 2px', color: '#999' }}>{word}</span>
                    );
                  } else {
                    return (
                      <span key={index} className="inline-block line-through" style={{ padding: '0 6px', margin: '0 2px', color: '#dc3545', backgroundColor: 'rgba(220,53,69,0.08)', borderRadius: '3px' }}>{word}</span>
                    );
                  }
                }

                return (
                  <span key={index} className="inline-block" style={{ padding: '0 6px', margin: '0 2px', color: '#444' }}>{word}</span>
                );
              })}
            </div>
            
            <div className="mt-6 bg-ocean-surface p-4 rounded-xl border border-primary/30 ring-4 ring-primary/5 transition-all">
              <input 
                ref={inputRef}
                autoFocus 
                className="w-full bg-transparent border-none focus:ring-0 text-primary placeholder-ocean-muted outline-none" 
                style={{ fontSize: '1.2em', fontFamily: '"Open Sans", "Inter", system-ui, sans-serif' }}
                placeholder={isFinished ? "Hoàn thành!" : "Gõ vào đây..."}
                type="text"
                value={currentInput}
                onChange={handleInput}
                disabled={isFinished}
              />
            </div>
          </div>
        )}
      </motion.div>
    );
  }

  // Lobby List
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-black text-ocean-text tracking-tight flex items-center gap-3">
            <Trophy className="w-8 h-8 text-primary" /> Multiplayer Arena
          </h1>
          <p className="text-ocean-muted mt-2">Nơi các cao thủ đua tốc độ thời gian thực.</p>
        </div>
        <button 
          onClick={createMatch}
          disabled={isCreating}
          className="bg-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-primary/90 transition-all flex items-center gap-2 shadow-sm"
        >
          {isCreating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
          Tạo Phòng Đua
        </button>
      </div>

      <div className="bg-ocean-surface rounded-3xl shadow-sm border border-black/5 overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
        ) : matches.length > 0 ? (
          <div className="divide-y divide-black/5">
            {matches.map(match => (
              <div key={match.id} className="p-6 flex flex-col md:flex-row items-center justify-between gap-4 hover:bg-ocean-card transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-ocean-text">Phòng của {match.creator?.username}</h3>
                    <p className="text-sm text-ocean-muted">Trạng thái: {match.status === 'waiting' ? 'Đang đợi người chơi' : 'Đang đua'}</p>
                  </div>
                </div>
                {match.status === 'waiting' && match.creator_id !== user.id && !match.joiner_id ? (
                  <button onClick={() => joinMatch(match.id)} className="bg-ocean-surface border border-primary text-primary px-6 py-2 rounded-xl font-bold hover:bg-primary hover:text-white transition-all">Vào Phòng</button>
                ) : match.creator_id === user.id ? (
                  <span className="text-sm font-bold text-ocean-muted bg-ocean-bg px-4 py-2 rounded-lg">Phòng Của Bạn</span>
                ) : (
                  <span className="text-sm font-bold text-ocean-muted">Đang xem</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center text-ocean-muted">Chưa có phòng nào. Hãy tạo phòng mới!</div>
        )}
      </div>
    </motion.div>
  );
};
