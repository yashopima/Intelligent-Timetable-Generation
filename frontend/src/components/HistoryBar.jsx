import React, { useState, useEffect, useCallback } from 'react';
import { getHistory } from '../services/api';
import { History, Calendar, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const HistoryBar = ({ refreshKey }) => {
  const [history, setHistory] = useState([]);

  const fetchHistory = useCallback(() => {
    getHistory()
      .then(res => setHistory(res.data))
      .catch(err => console.error("History fetch failed", err));
  }, []);

  // Fetch when mounted + whenever refreshKey changes (after new timetable generated)
  useEffect(() => {
    fetchHistory();
  }, [fetchHistory, refreshKey]);

  // Also refresh whenever the window regains focus (e.g., returning from a new tab)
  useEffect(() => {
    const onFocus = () => fetchHistory();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [fetchHistory]);

  if (history.length === 0) return null;

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="bg-slate-900 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-6 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 text-primary-400 font-black uppercase text-xs tracking-widest min-w-fit whitespace-nowrap">
          <History size={16} />
          <span>Last 5 Creations :</span>
        </div>

        <div className="flex items-center gap-4">
          <AnimatePresence>
            {history.map((item, idx) => (
              <motion.a
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: idx * 0.07 }}
                href={`/result/${item.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl hover:bg-slate-700 hover:border-primary-500/50 transition-all text-left min-w-[200px] no-underline cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center text-slate-400 group-hover:bg-primary-600 group-hover:text-white transition-colors">
                  <Calendar size={14} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="text-white text-xs font-black truncate leading-tight group-hover:text-primary-400 transition-colors">
                    {item.department || 'Untitled Dept'}
                  </p>
                  <p className="text-[10px] text-slate-500 font-bold mt-1">
                    {formatDate(item.timestamp)}
                  </p>
                </div>
                <ChevronRight size={14} className="text-slate-600 group-hover:text-primary-400 group-hover:translate-x-1 transition-all" />
              </motion.a>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default HistoryBar;
