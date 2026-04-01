import React, { useState, useEffect } from 'react';
import { Users, TrendingUp, ShieldCheck, Search, Activity, Clock, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface UserProfile {
  id: string;
  username: string;
  role: string;
  created_at: string;
}

interface TestResult {
  id: string;
  user_id: string;
  wpm: number;
  accuracy: number;
  created_at: string;
}

export const AdminPortal: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch all users
      const { data: usersData, error: usersErr } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (usersErr) throw usersErr;
      if (usersData) setUsers(usersData as UserProfile[]);

      // Fetch all results for analytics
      const { data: resultsData, error: resultsErr } = await supabase
        .from('results')
        .select('*')
        .order('created_at', { ascending: false });

      if (resultsErr) throw resultsErr;
      if (resultsData) setResults(resultsData as TestResult[]);

    } catch (err: any) {
      console.error("Admin Portal Data Fetch Error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const setAdminRole = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);
        
      if (error) throw error;
      
      // Update local state
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err: any) {
      console.error("Failed to update role:", err.message);
      alert("Failed to update role. Ensure you have the proper Row Level Security policies active.");
    }
  };

  // Analytics Calculations
  const totalUsers = users.length;
  const totalTests = results.length;
  const avgWpm = totalTests > 0 ? Math.round(results.reduce((acc, r) => acc + r.wpm, 0) / totalTests) : 0;
  const recentTests = results.filter(r => {
    const testDate = new Date(r.created_at);
    const dayAgo = new Date();
    dayAgo.setDate(dayAgo.getDate() - 1);
    return testDate > dayAgo;
  }).length;

  const filteredUsers = users.filter(u => 
    u.username?.toLowerCase().includes(search.toLowerCase()) || 
    u.id.includes(search)
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto space-y-8"
    >
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-ocean-text tracking-tight flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-primary" />
            Admin Dashboard
          </h2>
          <p className="text-ocean-muted mt-2">Manage users and platform analytics</p>
        </div>
      </header>

      {/* Analytics KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-ocean-surface p-6 rounded-2xl border border-black/5 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-widest">Total Users</span>
          </div>
          <p className="text-4xl font-black text-ocean-text">{loading ? '-' : totalUsers}</p>
        </div>
        
        <div className="bg-ocean-surface p-6 rounded-2xl border border-black/5 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-ocean-green/10 text-ocean-green rounded-xl">
              <Trophy className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-widest">Tests Completed</span>
          </div>
          <p className="text-4xl font-black text-ocean-text">{loading ? '-' : totalTests}</p>
        </div>

        <div className="bg-ocean-surface p-6 rounded-2xl border border-black/5 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-widest">Avg Speed</span>
          </div>
          <p className="text-4xl font-black text-ocean-text">{loading ? '-' : `${avgWpm} WPM`}</p>
        </div>

        <div className="bg-ocean-surface p-6 rounded-2xl border border-black/5 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <Activity className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold text-ocean-muted uppercase tracking-widest">Last 24h Tests</span>
          </div>
          <p className="text-4xl font-black text-ocean-text">{loading ? '-' : recentTests}</p>
        </div>
      </div>

      {/* User Management */}
      <div className="bg-ocean-surface rounded-3xl border border-black/5 shadow-sm overflow-hidden flex flex-col h-[600px]">
        <div className="p-6 border-b border-black/5 flex flex-col sm:flex-row justify-between items-center gap-4">
          <h3 className="text-xl font-bold text-ocean-text">User Registry</h3>
          <div className="relative w-full sm:w-auto">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-ocean-muted" />
            <input 
              type="text" 
              placeholder="Search users..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-64 bg-ocean-bg border border-black/5 rounded-xl py-2 pl-10 pr-4 focus:ring-2 focus:ring-primary outline-none text-sm"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-ocean-bg/50">
                  <th className="py-4 px-6 text-[10px] font-bold text-ocean-muted uppercase tracking-widest border-b border-black/5">User</th>
                  <th className="py-4 px-6 text-[10px] font-bold text-ocean-muted uppercase tracking-widest border-b border-black/5">Joined Date</th>
                  <th className="py-4 px-6 text-[10px] font-bold text-ocean-muted uppercase tracking-widest border-b border-black/5">Tests Taken</th>
                  <th className="py-4 px-6 text-[10px] font-bold text-ocean-muted uppercase tracking-widest border-b border-black/5">Role</th>
                  <th className="py-4 px-6 text-[10px] font-bold text-ocean-muted uppercase tracking-widest border-b border-black/5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-ocean-muted">No users found.</td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const userTests = results.filter(r => r.user_id === u.id);
                    return (
                      <tr key={u.id} className="hover:bg-ocean-bg/30 border-b border-black/5 last:border-0 transition-colors">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                              {u.username?.[0]?.toUpperCase() || 'U'}
                            </div>
                            <div>
                              <p className="font-bold text-ocean-text text-sm">{u.username || 'Unnamed User'}</p>
                              <p className="text-xs text-ocean-muted truncate w-32" title={u.id}>{u.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-sm text-ocean-text">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-4 px-6 text-sm text-ocean-text font-medium">
                          {userTests.length}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            u.role === 'admin' 
                              ? 'bg-amber-100 text-amber-800 border border-amber-200' 
                              : 'bg-slate-100 text-slate-800 border border-slate-200'
                          }`}>
                            {u.role || 'user'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => setAdminRole(u.id, u.role)}
                            disabled={user?.id === u.id} // prevent self-demotion
                            className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-all ${
                              user?.id === u.id
                                ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
                                : u.role === 'admin'
                                  ? 'bg-white text-ocean-red border-ocean-red/20 hover:bg-red-50'
                                  : 'bg-white text-primary border-primary/20 hover:bg-blue-50'
                            }`}
                          >
                            {u.role === 'admin' ? 'Demote' : 'Make Admin'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </motion.div>
  );
};
