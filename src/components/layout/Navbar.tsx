import React from 'react';
import { Search, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface NavbarProps {
  toggleSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ toggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-ocean-surface border-b border-black/5 shadow-sm flex justify-between items-center px-4 md:px-6 h-16 w-full font-sans antialiased">
      <div className="flex items-center gap-4 md:gap-8">
        <button 
          onClick={toggleSidebar}
          className="p-2 rounded-full text-ocean-muted hover:bg-primary/10 hover:text-primary transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 flex flex-col justify-center items-center gap-1 w-10 h-10"
          aria-label="Toggle Sidebar"
        >
          <span className="w-5 h-0.5 bg-current rounded-full"></span>
          <span className="w-5 h-0.5 bg-current rounded-full"></span>
          <span className="w-5 h-0.5 bg-current rounded-full"></span>
        </button>
        <Link to="/" className="text-xl md:text-2xl font-black text-primary tracking-tight">TypeMaster</Link>
        <nav className="hidden lg:flex items-center gap-6 h-full">
          <Link to="/typing-test" className="text-ocean-muted px-3 py-2 hover:text-primary font-medium transition-colors">Typing Test</Link>
          <Link to="/multiplayer" className="text-ocean-muted px-3 py-2 hover:text-primary font-medium transition-colors">Multiplayer</Link>
          <Link to="/practice" className="text-ocean-muted px-3 py-2 hover:text-primary font-medium transition-colors">Practice</Link>
        </nav>
      </div>
      <div className="flex items-center gap-2 md:gap-4">
        <div className="hidden lg:flex items-center bg-ocean-card rounded-full px-4 py-1.5 border border-black/5">
          <Search className="w-4 h-4 text-ocean-muted mr-2" />
          <input 
            className="bg-transparent border-none focus:ring-0 text-sm w-48 outline-none text-ocean-text placeholder-ocean-muted" 
            placeholder="Search competitions..." 
            type="text"
          />
        </div>
        
        {user ? (
          <div className="flex items-center gap-2 md:gap-4">
            <div className="flex items-center gap-2 bg-ocean-card px-2 md:px-3 py-1.5 rounded-lg border border-black/5">
              <div className="w-6 h-6 bg-primary/10 text-primary rounded-md flex items-center justify-center text-xs font-bold uppercase">
                {user.username[0]}
              </div>
              <span className="text-sm font-bold text-ocean-text hidden sm:block">{user.username}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="text-ocean-muted hover:text-ocean-red transition-colors p-2"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 md:gap-3">
            <Link to="/login" className="text-ocean-muted font-bold text-sm hover:text-primary transition-colors px-2 md:px-4">
              Login
            </Link>
            <Link to="/register" className="bg-primary text-white px-4 md:px-6 py-2 rounded-xl font-bold text-sm active:scale-95 duration-150 transition-all shadow-md shadow-primary/20">
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};
