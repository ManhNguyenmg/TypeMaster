import React, { useEffect, useState } from 'react';
import { Globe, Clock, ChevronDown, Award } from 'lucide-react';
import { motion } from 'motion/react';
import { LeaderboardEntry } from '@/types';
import { supabase } from '../lib/supabase';

export const Leaderboard: React.FC = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const { data, error } = await supabase
          .from('results')
          .select('*, profiles(username)')
          .order('wpm', { ascending: false })
          .limit(50);

        if (error) throw error;
        
        const formattedData: LeaderboardEntry[] = [];
        let rank = 1;
        
        if (data) {
          data.forEach((docData: any) => {
            formattedData.push({
              rank: rank++,
              user: docData.profiles?.username || 'Anonymous',
              wpm: docData.wpm,
              accuracy: docData.accuracy,
              language: docData.language || 'English',
              date: new Date(docData.created_at).toLocaleDateString(),
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${docData.user_id}`
            });
          });
        }
        setLeaderboard(formattedData);
      } catch (err) {
        console.error("Failed to fetch leaderboard:", err);
        setLeaderboard([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchLeaderboard();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const topThree = leaderboard.slice(0, 3);
  const others = leaderboard.slice(3);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-6xl mx-auto"
    >
      <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-black text-ocean-text tracking-tight mb-2">Global Leaderboard</h1>
          <p className="text-ocean-muted">Top typists competing for the highest speed and accuracy.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-ocean-surface border border-black/5 rounded-lg text-sm font-medium hover:bg-ocean-card transition-colors text-ocean-text">
            <Globe className="w-4 h-4 text-primary" />
            All Languages
            <ChevronDown className="w-4 h-4" />
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-ocean-surface border border-black/5 rounded-lg text-sm font-medium hover:bg-ocean-card transition-colors text-ocean-text">
            <Clock className="w-4 h-4 text-primary" />
            All Time
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end mb-16 px-4">
        {/* Rank 2 */}
        {topThree[1] && (
          <div className="order-2 md:order-1 flex flex-col items-center">
            <div className="relative mb-4 group">
              <div className="absolute -inset-1 bg-gradient-to-t from-slate-300 to-transparent rounded-full opacity-50"></div>
              <img 
                alt={topThree[1].user} 
                className="w-24 h-24 rounded-full border-4 border-white relative z-10" 
                src={topThree[1].avatar}
                referrerPolicy="no-referrer"
              />
              <div className="absolute -bottom-2 -right-2 bg-slate-400 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border-2 border-white z-20">2</div>
            </div>
            <div className="bg-ocean-surface p-6 rounded-t-2xl shadow-sm border border-b-0 border-black/5 w-full text-center h-40 flex flex-col justify-center">
              <h3 className="font-bold text-lg text-ocean-text">{topThree[1].user}</h3>
              <p className="text-primary font-black text-2xl">{topThree[1].wpm} WPM</p>
              <p className="text-[10px] text-ocean-muted uppercase tracking-widest font-bold">Accuracy {topThree[1].accuracy}%</p>
            </div>
          </div>
        )}

        {/* Rank 1 */}
        {topThree[0] && (
          <div className="order-1 md:order-2 flex flex-col items-center">
            <div className="relative mb-6">
              <Award className="absolute -top-10 left-1/2 -translate-x-1/2 text-amber-500 w-10 h-10 fill-amber-500" />
              <div className="absolute -inset-2 bg-gradient-to-t from-amber-200 to-transparent rounded-full animate-pulse"></div>
              <img 
                alt={topThree[0].user} 
                className="w-32 h-32 rounded-full border-4 border-white relative z-10" 
                src={topThree[0].avatar}
                referrerPolicy="no-referrer"
              />
              <div className="absolute -bottom-2 -right-2 bg-amber-500 text-white w-10 h-10 rounded-full flex items-center justify-center font-bold text-xl border-4 border-white z-20 shadow-lg">1</div>
            </div>
            <div className="bg-ocean-surface p-8 rounded-t-3xl shadow-md border border-b-0 border-amber-100 w-full text-center h-52 flex flex-col justify-center transform scale-105 z-10">
              <h3 className="font-black text-xl text-amber-600">{topThree[0].user}</h3>
              <p className="text-amber-600 font-black text-4xl">{topThree[0].wpm} WPM</p>
              <p className="text-[10px] text-amber-600/60 uppercase tracking-widest font-bold">Accuracy {topThree[0].accuracy}%</p>
            </div>
          </div>
        )}

        {/* Rank 3 */}
        {topThree[2] && (
          <div className="order-3 md:order-3 flex flex-col items-center">
            <div className="relative mb-4">
              <div className="absolute -inset-1 bg-gradient-to-t from-orange-200 to-transparent rounded-full opacity-50"></div>
              <img 
                alt={topThree[2].user} 
                className="w-24 h-24 rounded-full border-4 border-white relative z-10" 
                src={topThree[2].avatar}
                referrerPolicy="no-referrer"
              />
              <div className="absolute -bottom-2 -right-2 bg-orange-700/60 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border-2 border-white z-20">3</div>
            </div>
            <div className="bg-ocean-surface p-6 rounded-t-2xl shadow-sm border border-b-0 border-black/5 w-full text-center h-32 flex flex-col justify-center">
              <h3 className="font-bold text-lg text-ocean-text">{topThree[2].user}</h3>
              <p className="text-primary font-black text-2xl">{topThree[2].wpm} WPM</p>
              <p className="text-[10px] text-ocean-muted uppercase tracking-widest font-bold">Accuracy {topThree[2].accuracy}%</p>
            </div>
          </div>
        )}
      </div>

      <div className="bg-ocean-surface rounded-xl shadow-sm border border-black/5 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-ocean-card text-ocean-muted text-[10px] uppercase tracking-wider font-bold">
            <tr>
              <th className="px-6 py-4">Rank</th>
              <th className="px-6 py-4">User</th>
              <th className="px-6 py-4">WPM</th>
              <th className="px-6 py-4">Accuracy</th>
              <th className="px-6 py-4">Language</th>
              <th className="px-6 py-4 text-right">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {others.map((entry) => (
              <tr key={entry.rank} className="hover:bg-ocean-card transition-colors group">
                <td className="px-6 py-4 font-bold text-ocean-muted">{entry.rank}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <img 
                      alt={entry.user} 
                      className="w-8 h-8 rounded-full bg-ocean-bg" 
                      src={entry.avatar} 
                      referrerPolicy="no-referrer" 
                    />
                    <span className="font-semibold text-ocean-text">{entry.user}</span>
                  </div>
                </td>
                <td className="px-6 py-4 font-black text-primary">{entry.wpm}</td>
                <td className="px-6 py-4 text-ocean-muted">{entry.accuracy}%</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 text-[10px] font-bold rounded bg-ocean-bg text-ocean-text`}>
                    {entry.language}
                  </span>
                </td>
                <td className="px-6 py-4 text-right text-xs text-ocean-muted">{entry.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {others.length === 0 && leaderboard.length < 4 && (
          <div className="p-12 text-center text-ocean-muted">
            No more entries found.
          </div>
        )}
      </div>

      <div className="p-6 bg-ocean-surface text-center">
        <button className="text-primary font-bold hover:underline">View Full Leaderboard</button>
      </div>
    </motion.div>
  );
};
