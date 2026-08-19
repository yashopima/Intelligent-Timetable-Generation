import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHistory } from '../services/api';
import { History, Calendar, Clock, ChevronRight, ArrowLeft, Layers } from 'lucide-react';
import { motion } from 'framer-motion';

const HistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getHistory()
      .then(res => { setHistory(res.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'just now';
  };

  return (
    <div className="min-h-screen bg-slate-50 py-16 px-6">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-6 mb-14">
          <button
            onClick={() => navigate('/')}
            className="p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-600 transition-all"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-5xl font-black text-slate-900 tracking-tight flex items-center gap-4">
              <History className="text-primary-600" size={40} />
              Timetable History
            </h1>
            <p className="text-slate-500 mt-2 font-medium text-lg">
              Your last {history.length} generated timetables — click any to view in a new tab
            </p>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <div className="w-12 h-12 border-4 border-primary-600/30 border-t-primary-600 rounded-full animate-spin" />
          </div>
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="w-24 h-24 bg-slate-100 rounded-[2.5rem] flex items-center justify-center mb-6">
              <Layers size={40} className="text-slate-400" />
            </div>
            <h2 className="text-2xl font-black text-slate-700 mb-3">No timetables yet</h2>
            <p className="text-slate-500 font-medium mb-8 max-w-md">
              Generate your first timetable from the Setup Dashboard to see it here.
            </p>
            <button
              onClick={() => navigate('/setup')}
              className="px-8 py-4 bg-primary-600 text-white rounded-2xl font-black hover:scale-105 transition-all shadow-xl shadow-primary-600/30"
            >
              Go to Setup Dashboard
            </button>
          </div>
        ) : (
          <div className="grid gap-6">
            {history.map((item, idx) => (
              <motion.a
                key={item.id}
                href={`/result/${item.id}`}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="group block bg-white border border-slate-200 rounded-3xl p-8 hover:border-primary-400 hover:shadow-xl hover:shadow-primary-600/10 transition-all no-underline cursor-pointer"
              >
                <div className="flex items-start justify-between gap-6">
                  {/* Left: rank badge + info */}
                  <div className="flex items-start gap-6">
                    <div className={`flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl shadow-lg
                      ${idx === 0 ? 'bg-primary-600 text-white shadow-primary-600/30' : 'bg-slate-100 text-slate-500'}`}
                    >
                      {idx + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        {idx === 0 && (
                          <span className="px-3 py-1 text-xs font-black bg-primary-50 text-primary-600 rounded-full border border-primary-100">
                            LATEST
                          </span>
                        )}
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                          {timeAgo(item.timestamp)}
                        </span>
                      </div>
                      <h2 className="text-2xl font-black text-slate-900 group-hover:text-primary-600 transition-colors">
                        {item.department || 'Untitled Department'}
                      </h2>
                      <div className="flex items-center gap-2 mt-2 text-slate-500">
                        <Clock size={14} />
                        <span className="text-sm font-medium">{formatDate(item.timestamp)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: arrow */}
                  <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-slate-100 group-hover:bg-primary-600 flex items-center justify-center transition-all">
                    <ChevronRight size={20} className="text-slate-400 group-hover:text-white transition-colors" />
                  </div>
                </div>

                {/* Stats bar */}
                {item.timetable && (
                  <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap gap-4">
                    {Object.keys(item.timetable).map(yr => (
                      <span key={yr} className="px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold text-slate-600">
                        Year {yr} — {Object.keys(item.timetable[yr]).length} section(s)
                      </span>
                    ))}
                  </div>
                )}
              </motion.a>
            ))}
          </div>
        )}

        {/* CTA */}
        {history.length > 0 && (
          <div className="mt-12 text-center">
            <button
              onClick={() => navigate('/setup')}
              className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-black hover:bg-slate-800 transition-all shadow-xl"
            >
              ＋ Generate a New Timetable
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;
