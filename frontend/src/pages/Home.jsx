import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ArrowRight, History } from 'lucide-react';
import { motion } from 'framer-motion';

const Home = ({ user }) => {
  const navigate = useNavigate();

  return (
    <div 
      className="relative min-h-[calc(100vh-80px)] text-slate-900 overflow-hidden flex flex-col items-center justify-center p-6 bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('/bg.png')" }}
    >
      {/* Background decoration & overlay */}
      <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] z-0 pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none mix-blend-multiply opacity-50">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary-300 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-300 rounded-full blur-[120px]" />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 max-w-4xl text-center space-y-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex justify-center"
        >
          <div className="p-8 premium-card inline-flex">
            <Calendar size={64} className="text-primary-600 drop-shadow-sm" />
          </div>
        </motion.div>

        <div className="space-y-6">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-7xl md:text-8xl font-black tracking-tight text-slate-900"
          >
            Smart <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-blue-600">Scheduling</span><br/>Simplified.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-2xl text-slate-500 max-w-2xl mx-auto leading-relaxed font-medium"
          >
            The world's most intuitive automated timetable generator. 
            clash-free, optimized, and ready in seconds.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-6 justify-center items-center pt-4"
        >
          <button
            onClick={() => navigate('/setup')}
            className="group px-10 py-5 bg-gradient-to-r from-primary-600 to-blue-600 text-white rounded-[2rem] font-black text-xl flex items-center gap-3 transition-all shadow-xl shadow-primary-600/30 hover:scale-105 active:scale-95"
          >
            Start Creating
            <ArrowRight className="group-hover:translate-x-2 transition-transform" />
          </button>
          
          {!user && (
            <button 
              onClick={() => navigate('/auth')}
              className="px-10 py-5 bg-white/90 backdrop-blur-md text-slate-900 rounded-[2rem] font-black text-xl border-2 border-slate-200 transition-all hover:bg-white shadow-lg hover:border-primary-200"
            >
              Sign In
            </button>
          )}

          {user && (
            <button 
              onClick={() => navigate('/setup')}
              className="px-10 py-5 bg-slate-900 text-white rounded-[2rem] font-black text-xl transition-all shadow-xl hover:bg-slate-800"
            >
              Go to Dashboard
            </button>
          )}
        </motion.div>
      </div>

      {/* Footer hint */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="absolute bottom-12 text-slate-400 font-bold flex items-center gap-2"
      >
        <History size={18} />
        <span>Access previous creations via the top bar after login</span>
      </motion.div>
    </div>
  );
};

export default Home;
