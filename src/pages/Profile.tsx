import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';
import { Clock, Award, TrendingUp, Activity } from 'lucide-react';

interface TestResult {
  id: string;
  wpm: number;
  accuracy: number;
  mistakes: number;
  time: number;
  word_count: number;
  language: string;
  created_at: string;
}

export const Profile: React.FC = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState<TestResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!user) return;
      try {
        const { data, error } = await supabase
          .from('results')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        if (data) setHistory(data as TestResult[]);
      } catch (err) {
        console.error("Failed to fetch history:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchHistory();
  }, [user]);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-ocean-muted">Please log in to view your profile.</p>
      </div>
    );
  }

  const bestWpm = history.length > 0 ? Math.max(...history.map(r => r.wpm)) : 0;
  const avgWpm = history.length > 0 ? Math.round(history.reduce((acc, r) => acc + r.wpm, 0) / history.length) : 0;
  const testsTaken = history.length;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto"
    >
      <div className="bg-ocean-surface rounded-3xl p-8 shadow-sm border border-black/5 mb-8 flex flex-col md:flex-row items-center md:items-start gap-8">
        <div className="relative">
          <img 
            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`} 
            alt={user.username}
            className="w-32 h-32 rounded-full bg-ocean-card border-4 border-white shadow-md"
          />
          <div className="absolute bottom-2 right-2 w-6 h-6 bg-ocean-green border-2 border-white rounded-full"></div>
        </div>
        
        <div className="flex-1 text-center md:text-left">
          <h1 className="text-3xl font-black text-ocean-text mb-2">{user.username}</h1>
          <p className="text-ocean-muted font-medium mb-6">{user.email}</p>
          
          <div className="flex flex-wrap justify-center md:justify-start gap-4">
            <div className="bg-ocean-card px-6 py-4 rounded-2xl border border-black/5 flex items-center gap-4">
              <div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-ocean-muted uppercase tracking-widest">Best WPM</p>
                <p className="text-2xl font-black text-ocean-text">{bestWpm}</p>
              </div>
            </div>
            
            <div className="bg-ocean-card px-6 py-4 rounded-2xl border border-black/5 flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-500/10 text-blue-500 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-ocean-muted uppercase tracking-widest">Avg WPM</p>
                <p className="text-2xl font-black text-ocean-text">{avgWpm}</p>
              </div>
            </div>
            
            <div className="bg-ocean-card px-6 py-4 rounded-2xl border border-black/5 flex items-center gap-4">
              <div className="w-10 h-10 bg-purple-500/10 text-purple-500 rounded-xl flex items-center justify-center">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-ocean-muted uppercase tracking-widest">Tests Taken</p>
                <p className="text-2xl font-black text-ocean-text">{testsTaken}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-ocean-surface rounded-3xl shadow-sm border border-black/5 overflow-hidden">
        <div className="p-6 border-b border-black/5 flex items-center gap-3">
          <Clock className="w-5 h-5 text-ocean-muted" />
          <h2 className="text-lg font-bold text-ocean-text">Recent Tests</h2>
        </div>
        
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : history.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-ocean-card text-ocean-muted text-[10px] uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">WPM</th>
                  <th className="px-6 py-4">Accuracy</th>
                  <th className="px-6 py-4">Language</th>
                  <th className="px-6 py-4">Time/Words</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {history.map((test) => (
                  <tr key={test.id} className="hover:bg-ocean-card transition-colors">
                    <td className="px-6 py-4 text-sm text-ocean-muted font-medium">
                      {new Date(test.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 font-black text-primary">{test.wpm}</td>
                    <td className="px-6 py-4 text-ocean-muted font-medium">{test.accuracy}%</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-[10px] font-bold rounded bg-ocean-bg text-ocean-text">
                        {test.language}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-ocean-muted">
                      {test.time}s {test.word_count ? `/ ${test.word_count} words` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-ocean-muted">
            You haven't taken any tests yet.
          </div>
        )}
      </div>
    </motion.div>
  );
};
