import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { History, LogIn, LogOut, User, CalendarDays } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Navbar = ({ user, onLogout }) => {
  const navigate = useNavigate();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLoginClick = () => {
    navigate('/auth');
  };

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    setShowLogoutConfirm(false);
    onLogout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-[60] bg-white/80 backdrop-blur-xl border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 hover:scale-102 transition-transform">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-600/20">
            <CalendarDays size={24} />
          </div>
          <span className="text-xl font-black text-slate-900 tracking-tight">Timetable <span className="text-primary-600">AI</span></span>
        </Link>

        {/* Navigation */}
        <div className="hidden md:flex items-center gap-8">
          <Link to="/" className="text-slate-600 font-bold hover:text-primary-600 transition-colors">Home</Link>
          {user && (
            <Link to="/history" className="flex items-center gap-2 text-slate-600 font-bold hover:text-primary-600 transition-colors">
              <History size={16} /> History
            </Link>
          )}
        </div>

        {/* User Actions */}
        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <Link 
                to="/account"
                className="hidden md:flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-700 rounded-xl font-bold hover:bg-slate-100 transition-colors"
              >
                <User size={18} className="text-primary-600" />
                My Account
              </Link>
              <button 
                onClick={handleLogoutClick}
                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          ) : (
            <button 
              onClick={handleLoginClick}
              className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-bold-shadow-xl shadow-slate-900/20 hover:scale-105 active:scale-95 transition-all"
            >
              <LogIn size={20} /> Login
            </button>
          )}
        </div>
      </div>

      {/* Custom Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-slate-100"
            >
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <LogOut size={32} />
              </div>
              <h3 className="text-2xl font-bold text-center text-slate-900 mb-2">Log Out?</h3>
              <p className="text-slate-500 text-center mb-8 font-medium">Are you sure you want to log out of your account?</p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmLogout}
                  className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl shadow-lg shadow-red-600/30 hover:bg-red-700 transition-colors"
                >
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
