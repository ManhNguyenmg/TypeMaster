import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronDown, RefreshCw, CheckCircle, AlertCircle, TrendingUp, Keyboard, Hash } from 'lucide-react';
import { motion } from 'motion/react';
import { LANGUAGES } from '../constants/languages';
import { generateWords, calculateAccuracy, calculatePenalty } from '../utils/typing';
import { useAuth } from '../context/AuthContext';
import { useLocation } from 'react-router-dom';

export const TypingTest: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const customText = location.state?.customText as string | undefined;

  const [wordCount, setWordCount] = useState(() => parseInt(sessionStorage.getItem("typingWordCount") || "200"));
  const [language, setLanguage] = useState(() => sessionStorage.getItem("typingLanguage") || "English");
  const [testTime, setTestTime] = useState(() => parseInt(sessionStorage.getItem("typingTestTime") || "60"));
  const [words, setWords] = useState<string[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentInput, setCurrentInput] = useState("");
  const [timeLeft, setTimeLeft] = useState(testTime);
  const [isActive, setIsActive] = useState(false);
  const [results, setResults] = useState<{ wpm: number; accuracy: number; mistakes: number; correctKeystrokes: number; wrongKeystrokes: number } | null>(null);
  const [previousWpm, setPreviousWpm] = useState(0);
  const [correctWords, setCorrectWords] = useState<boolean[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [liveWpm, setLiveWpm] = useState(0);

  // BUG 9 FIX: Use useState for keystroke counters so UI updates in real-time
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [wrongKeystrokes, setWrongKeystrokes] = useState(0);

  // useRef for values used inside timer calculation (avoids stale closure)
  const correctKeystrokesRef = useRef(0);
  const wrongKeystrokesRef = useRef(0);
  const totalWordsTypedRef = useRef(0);
  const correctWordsCountRef = useRef(0);
  const startTimeRef = useRef(0);

  // Anti-cheat
  const keystrokeTimingsRef = useRef<number[]>([]);
  const lastKeystrokeTimeRef = useRef(0);
  const honeypotTriggered = useRef(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const wordsContainerRef = useRef<HTMLDivElement>(null);
  const currentWordRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    sessionStorage.setItem("typingWordCount", wordCount.toString());
  }, [wordCount]);

  useEffect(() => {
    sessionStorage.setItem("typingLanguage", language);
  }, [language]);

  useEffect(() => {
    sessionStorage.setItem("typingTestTime", testTime.toString());
  }, [testTime]);

  const initTest = useCallback(async () => {
    let newWords: string[] = [];
    if (customText) {
      newWords = customText.split(/\s+/).filter(w => w.length > 0);
    } else {
      newWords = await generateWords(wordCount, language);
    }
    setWords(newWords);
    setCurrentWordIndex(0);
    setCurrentInput("");
    setTimeLeft(testTime);
    setIsActive(false);
    setResults(null);
    setCorrectWords([]);
    setMistakes(0);
    setLiveWpm(0);
    setCorrectKeystrokes(0);
    setWrongKeystrokes(0);

    // Reset refs
    correctKeystrokesRef.current = 0;
    wrongKeystrokesRef.current = 0;
    totalWordsTypedRef.current = 0;
    correctWordsCountRef.current = 0;
    startTimeRef.current = 0;
    keystrokeTimingsRef.current = [];
    lastKeystrokeTimeRef.current = 0;
    honeypotTriggered.current = false;
    
    if (wordsContainerRef.current) {
      wordsContainerRef.current.scrollTop = 0;
    }

    const savedWpm = sessionStorage.getItem("lastWpm");
    if (savedWpm) setPreviousWpm(parseInt(savedWpm));
  }, [wordCount, language, testTime, customText]);

  useEffect(() => {
    initTest();
  }, [initTest]);

  // 10FF exact scroll: The typing container shows exactly 2 lines.
  // When the user reaches the 2nd line, it scrolls down so the 2nd line becomes the top line.
  useEffect(() => {
    if (currentWordRef.current && wordsContainerRef.current) {
      const container = wordsContainerRef.current;
      const word = currentWordRef.current;
      // If the word has wrapped (its offset is greater than 10px from the top),
      // we scroll the container so that this wrapped line sits precisely at the top.
      if (word.offsetTop > 10) {
        container.scrollTop = word.offsetTop;
      } else {
        container.scrollTop = 0;
      }
    }
  }, [currentWordIndex]);

  // Timer runs INDEPENDENTLY — no keystroke deps.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (isActive && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      finishTest();
    }
    return () => clearInterval(timer);
  }, [isActive, timeLeft]);

  // Live WPM update
  useEffect(() => {
    let wpmTimer: ReturnType<typeof setInterval>;
    if (isActive) {
      wpmTimer = setInterval(() => {
        if (startTimeRef.current > 0) {
          const elapsedMs = performance.now() - startTimeRef.current;
          const elapsedMin = elapsedMs / 60000;
          if (elapsedMin > 0) {
            const net = Math.max(0, correctKeystrokesRef.current - wrongKeystrokesRef.current);
            setLiveWpm(Math.round((net / 5) / elapsedMin));
          }
        }
      }, 500);
    }
    return () => clearInterval(wpmTimer);
  }, [isActive]);

  const finishTest = async () => {
    if (honeypotTriggered.current) return;
    
    setIsActive(false);
    
    const elapsedMs = performance.now() - startTimeRef.current;
    const elapsedMin = elapsedMs / 60000;
    const net = Math.max(0, correctKeystrokesRef.current - wrongKeystrokesRef.current);
    const finalWpm = elapsedMin > 0 ? Math.round((net / 5) / elapsedMin) : 0;
    const finalAccuracy = calculateAccuracy(correctWordsCountRef.current, totalWordsTypedRef.current);
    
    setResults({
      wpm: finalWpm,
      accuracy: finalAccuracy,
      mistakes,
      correctKeystrokes: correctKeystrokesRef.current,
      wrongKeystrokes: wrongKeystrokesRef.current,
    });
    sessionStorage.setItem("lastWpm", finalWpm.toString());
    setPreviousWpm(finalWpm);

    if (user) {
      try {
        const { supabase } = await import('../lib/supabase');
        
        await supabase.from('results').insert({
          user_id: user.id,
          wpm: finalWpm,
          accuracy: finalAccuracy,
          mistakes,
          time: testTime,
          word_count: wordCount,
          language,
          correct_keystrokes: correctKeystrokesRef.current,
          wrong_keystrokes: wrongKeystrokesRef.current
        });
      } catch (err) {
        console.error("Failed to save result:", err);
      }
    }
  };

  // Anti-cheat: track keystroke timing
  const handleKeyDown = (_e: React.KeyboardEvent) => {
    const now = Date.now();
    if (lastKeystrokeTimeRef.current > 0) {
      const delta = now - lastKeystrokeTimeRef.current;
      if (keystrokeTimingsRef.current.length < 200) {
        keystrokeTimingsRef.current.push(delta);
      }
    }
    lastKeystrokeTimeRef.current = now;
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (!isActive && value.length > 0) {
      setIsActive(true);
      startTimeRef.current = performance.now();
    }

    if (value.endsWith(" ")) {
      const trimmedValue = value.trim();
      const isCorrect = trimmedValue === words[currentWordIndex];
      
      setCorrectWords(prev => [...prev, isCorrect]);
      totalWordsTypedRef.current += 1;
      
      if (isCorrect) {
        // BUG 1 FIX: INCREMENT correctWordsCount
        correctWordsCountRef.current += 1;
        const keystrokes = words[currentWordIndex].length + 1; // +1 for space
        correctKeystrokesRef.current += keystrokes;
        setCorrectKeystrokes(correctKeystrokesRef.current); // BUG 9 FIX: sync state
      } else {
        const penalty = calculatePenalty(words[currentWordIndex].length);
        wrongKeystrokesRef.current += penalty;
        setWrongKeystrokes(wrongKeystrokesRef.current); // BUG 9 FIX: sync state
        setMistakes(prev => prev + 1);
      }
      
      setCurrentWordIndex(prev => prev + 1);
      setCurrentInput("");
    } else {
      setCurrentInput(value);
    }
  };

  // --- RENDER ---
  // 10FF strictly uses exactly 2 lines visible at any time.
  // 1 line = 38px, total height = 76px. No extra padding top/bottom.
  const wordFontStyle: React.CSSProperties = { 
    fontSize: '24px', 
    lineHeight: '38px', 
    fontFamily: '"Open Sans", "Inter", system-ui, sans-serif',
    letterSpacing: '0.02em',
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-5xl mx-auto space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-ocean-surface p-6 rounded-xl shadow-sm border border-black/5">
        <div className="flex flex-wrap items-center gap-4 md:gap-6">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-widest mb-1">Time</span>
            <div className="relative">
              <select 
                value={testTime}
                onChange={(e) => setTestTime(parseInt(e.target.value))}
                className="appearance-none bg-ocean-card border border-black/5 rounded-lg py-2 pl-4 pr-10 focus:ring-2 focus:ring-primary text-sm font-semibold text-ocean-text outline-none"
              >
                <option value={10}>10s</option>
                <option value={30}>30s</option>
                <option value={60}>60s</option>
                <option value={120}>120s</option>
              </select>
              <ChevronDown className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-widest mb-1">Words</span>
            <div className="relative">
              <select 
                value={wordCount}
                onChange={(e) => setWordCount(parseInt(e.target.value))}
                className="appearance-none bg-ocean-card border border-black/5 rounded-lg py-2 pl-4 pr-10 focus:ring-2 focus:ring-primary text-sm font-semibold text-ocean-text outline-none"
              >
                <option value={100}>100</option>
                <option value={200}>200</option>
                <option value={500}>500</option>
                <option value={1000}>1000</option>
              </select>
              <Hash className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-widest mb-1">Language</span>
            <div className="relative">
              <select 
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="appearance-none bg-ocean-card border border-black/5 rounded-lg py-2 pl-4 pr-10 focus:ring-2 focus:ring-primary text-sm font-semibold text-ocean-text outline-none"
              >
                {LANGUAGES.map(lang => (
                  <option key={lang.id} value={lang.id}>{lang.name}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-ocean-muted pointer-events-none" />
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-4 bg-primary/5 px-6 py-4 rounded-xl border border-primary/10">
          <div className="text-center">
            <span className="block text-[10px] font-bold text-primary/60 uppercase tracking-tighter">Time Left</span>
            <span className="text-3xl font-black text-primary tabular-nums">{timeLeft}s</span>
          </div>
          <div className="h-10 w-px bg-primary/20"></div>
          <div className="text-center">
            <span className="block text-[10px] font-bold text-primary/60 uppercase tracking-tighter">Live WPM</span>
            <span className="text-3xl font-black text-primary tabular-nums">{isActive ? liveWpm : previousWpm}</span>
          </div>
          <div className="h-10 w-px bg-primary/20"></div>
          <div className="text-center">
            <span className="block text-[10px] font-bold text-emerald-600/60 uppercase tracking-tighter">Keystrokes</span>
            {/* BUG 9 FIX: Now using useState so these re-render immediately */}
            <div>
              <span className="text-lg font-black text-emerald-600 tabular-nums">{correctKeystrokes}</span>
              <span className="text-slate-300 mx-0.5">|</span>
              <span className="text-lg font-black text-red-500 tabular-nums">{wrongKeystrokes}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-ocean-surface p-8 rounded-2xl shadow-sm border border-black/5 relative overflow-hidden">
          <div className="absolute top-4 right-4 flex gap-2 z-20">
            <button onClick={initTest} className="p-2 text-ocean-muted hover:text-primary transition-colors">
              <RefreshCw className={`w-5 h-5 ${isActive ? 'animate-spin' : ''}`} />
            </button>
          </div>
          {/* Exact 2-lines (76px) container like 10FF, with no extra whitespace padding inside */}
          <div 
            ref={wordsContainerRef}
            className="h-[76px] overflow-hidden w-full select-none relative"
            style={wordFontStyle}
          >
            {words.map((word, index) => {
              const isCurrent = index === currentWordIndex;

              if (isCurrent) {
                // BUG 5 FIX: 10FF uses a light gray BACKGROUND on the active word, not just underline
                // BUG 2 FIX: Do NOT dim chars while typing — keep them BLACK until Space is pressed
                return (
                  <span 
                    key={index} 
                    ref={currentWordRef}
                    className="inline-block relative rounded"
                    style={{ 
                      padding: '0 6px', 
                      margin: '0 2px',
                      backgroundColor: '#e2e2e2', // 10FF exact highlight color
                    }}
                  >
                    {word.split('').map((char, charIdx) => {
                      let charStyle: React.CSSProperties = { color: '#333' }; // default: dark text
                      if (charIdx < currentInput.length) {
                        if (currentInput[charIdx] !== char) {
                          // Wrong char: red text, subtle red bg
                          charStyle = { color: '#dc3545', backgroundColor: 'rgba(220,53,69,0.12)', borderRadius: '2px' };
                        }
                        // BUG 2 FIX: Correct chars stay BLACK — no dimming, no color change
                        // This is exactly how 10FF works. Only after Space does the word change.
                      }
                      return <span key={charIdx} style={charStyle}>{char}</span>;
                    })}
                    {/* Extra chars typed beyond word length */}
                    {currentInput.length > word.length && (
                      <span style={{ color: '#dc3545', backgroundColor: 'rgba(220,53,69,0.12)', borderRadius: '2px' }}>
                        {currentInput.slice(word.length)}
                      </span>
                    )}
                  </span>
                );
              }

              // Past/Future words
              if (index < currentWordIndex) {
                if (correctWords[index]) {
                  // BUG 7 FIX: Correct words stay dark, just slightly dimmed. NOT green.
                  return (
                    <span 
                      key={index} 
                      className="inline-block"
                      style={{ padding: '0 6px', margin: '0 2px', color: '#999', transition: 'color 0.15s' }}
                    >
                      {word}
                    </span>
                  );
                } else {
                  // BUG 6 FIX: Wrong words get a red tinted background + strikethrough
                  return (
                    <span 
                      key={index} 
                      className="inline-block line-through"
                      style={{ 
                        padding: '0 6px', 
                        margin: '0 2px', 
                        color: '#dc3545', 
                        backgroundColor: 'rgba(220,53,69,0.08)',
                        borderRadius: '3px',
                        transition: 'all 0.15s',
                      }}
                    >
                      {word}
                    </span>
                  );
                }
              }

              // Future (untyped) words
              return (
                <span 
                  key={index} 
                  className="inline-block"
                  style={{ padding: '0 6px', margin: '0 2px', color: '#444' }}
                >
                  {word}
                </span>
              );
            })}
          </div>
        </div>

        {/* Input field — sans-serif matching words */}
        <div className="bg-ocean-surface p-5 rounded-2xl shadow-md border border-primary/30 ring-4 ring-primary/5 transition-all relative">
          {/* Honeypot - anti-cheat bot trap */}
          <input
            type="text"
            className="absolute opacity-0 pointer-events-none h-0 w-0 overflow-hidden"
            tabIndex={-1}
            autoComplete="off"
            name="human_verify"
            aria-hidden="true"
            onChange={(e) => {
              if (e.target.value) {
                honeypotTriggered.current = true;
                setIsActive(false);
                setResults({ wpm: 0, accuracy: 0, mistakes: 999, correctKeystrokes: 0, wrongKeystrokes: 0 });
              }
            }}
          />
          <input 
            ref={inputRef}
            autoFocus 
            className="w-full bg-transparent border-none focus:ring-0 text-primary placeholder-slate-300 outline-none" 
            style={{ fontSize: '1.2em', fontFamily: '"Open Sans", "Inter", system-ui, sans-serif' }}
            placeholder="Start typing here..." 
            type="text"
            value={currentInput}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            disabled={timeLeft === 0}
          />
        </div>

        {results && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            <div className="bg-ocean-surface p-6 rounded-xl border border-black/5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-emerald-50 text-ocean-green flex items-center justify-center">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-wider">Accuracy</span>
                <div className="text-xl font-bold text-ocean-text">{results.accuracy}%</div>
              </div>
            </div>
            <div className="bg-ocean-surface p-6 rounded-xl border border-black/5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-wider">Keystrokes</span>
                <div className="text-xl font-bold text-ocean-text">
                  <span className="text-ocean-green">({results.correctKeystrokes}</span>
                  <span className="text-ocean-muted opacity-50"> | </span>
                  <span className="text-ocean-red">{results.wrongKeystrokes})</span>
                  <span className="text-ocean-text ml-1">{results.correctKeystrokes + results.wrongKeystrokes}</span>
                </div>
              </div>
            </div>
            <div className="bg-ocean-surface p-6 rounded-xl border border-black/5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-wider">WPM</span>
                <div className="text-xl font-bold text-ocean-text">{results.wpm}</div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <div className="relative bg-gradient-to-r from-primary to-blue-700 p-8 rounded-2xl text-white overflow-hidden">
        <div className="relative z-10 max-w-lg">
          <h3 className="text-2xl font-bold mb-2">Compete with the World</h3>
          <p className="text-blue-100 mb-6">Join live typing races and climb the leaderboard. Unlock achievements as you reach new speed milestones.</p>
          <button className="bg-white text-primary font-bold px-6 py-3 rounded-xl hover:bg-blue-50 transition-colors shadow-lg">Start Arena Match</button>
        </div>
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-20 pointer-events-none flex items-center justify-center">
          <Keyboard className="w-48 h-48" />
        </div>
      </div>
    </motion.div>
  );
};
