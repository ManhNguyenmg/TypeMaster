import React from 'react';
import { Keyboard, Users, GraduationCap, Trophy, User, HelpCircle, LayoutDashboard, FileText, BarChart3, LogOut } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  const navItems = isAdmin ? [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin' },
    { icon: FileText, label: 'Review Queue', path: '/admin/review' },
    { icon: Users, label: 'User Content', path: '/admin/content' },
    { icon: BarChart3, label: 'Analytics', path: '/admin/analytics' },
  ] : [
    { icon: Keyboard, label: 'Typing Test', path: '/typing-test' },
    { icon: Users, label: 'Multiplayer', path: '/multiplayer' },
    { icon: GraduationCap, label: 'Practice', path: '/practice' },
    { icon: Trophy, label: 'Leaderboard', path: '/leaderboard' },
    { icon: User, label: 'Profile', path: '/profile' },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
      
      <aside 
        className={cn(
          "fixed left-0 top-16 bottom-0 w-64 bg-ocean-surface border-r border-black/5 flex flex-col p-4 space-y-2 text-sm font-medium z-40 transition-transform duration-300 ease-in-out overflow-x-hidden",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="mb-4 px-2">
          <h2 className="text-lg font-bold text-ocean-text">{isAdmin ? 'Admin Portal' : 'Navigation'}</h2>
          <p className="text-xs text-ocean-muted">{isAdmin ? 'ADMIN PANEL' : 'Improve your typing speed'}</p>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => {
                if (window.innerWidth < 768) setIsOpen(false);
              }}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                location.pathname === item.path 
                  ? "bg-primary/10 text-primary" 
                  : "text-ocean-muted hover:bg-ocean-card hover:text-ocean-text hover:translate-x-1"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="pt-4 border-t border-black/5 space-y-1">
          <Link 
            to="/help" 
            onClick={() => {
              if (window.innerWidth < 768) setIsOpen(false);
            }}
            className="flex items-center gap-3 px-3 py-2.5 text-ocean-muted hover:bg-ocean-card hover:text-ocean-text hover:translate-x-1 transition-all rounded-lg"
          >
            <HelpCircle className="w-5 h-5" />
            <span>Help</span>
          </Link>
          {isAdmin && (
            <Link 
              to="/" 
              onClick={() => {
                if (window.innerWidth < 768) setIsOpen(false);
              }}
              className="flex items-center gap-3 px-3 py-2.5 text-ocean-muted hover:bg-ocean-card hover:text-ocean-text hover:translate-x-1 transition-all rounded-lg mt-4"
            >
              <LogOut className="w-5 h-5" />
              <span>Exit Admin</span>
            </Link>
          )}
        </div>
      </aside>
    </>
  );
};
