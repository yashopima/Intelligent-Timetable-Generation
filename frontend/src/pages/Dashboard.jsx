import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Building2, BookOpen, Users, School, Clock, 
  Plus, Trash2, Save, Wand2, ChevronDown, ChevronUp, AlertCircle, CheckCircle2, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getConfig, updateConfig, generateTimetable } from '../services/api';
import { parseBulkConfig, stringifyConfig } from '../services/parser';

const Section = ({ id, title, icon: Icon, children, expandedSection, setExpandedSection }) => {
  const isOpen = expandedSection === id;
  return (
    <motion.div layout className="premium-card overflow-hidden mb-4">
      <button 
        onClick={() => setExpandedSection(isOpen ? null : id)}
        className={`w-full flex items-center justify-between p-6 transition-colors ${isOpen ? 'bg-primary-50/50' : 'hover:bg-slate-50'}`}
      >
        <div className="flex items-center gap-4">
          <div className={`p-2 rounded-lg ${isOpen ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
            <Icon size={20} />
          </div>
          <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
        </div>
        {isOpen ? <ChevronUp className="text-slate-400" /> : <ChevronDown className="text-slate-400" />}
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="border-t border-slate-100"
          >
            <div className="p-6 bg-white space-y-4">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const Dashboard = ({ onGenerated }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(null); // holds {id} of just-generated timetable
  const [saveStatus, setSaveStatus] = useState('idle'); // idle, saving, saved, error
  const [error, setError] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [inputMode, setInputMode] = useState('interactive'); // 'interactive' or 'bulk'
  const [bulkText, setBulkText] = useState('');
  const [config, setConfig] = useState({
    department: '',
    subjects: { 1: [], 2: [], 3: [] },
    teachers: [],
    classrooms: [],
    slots: [],
    days: [],
    manualFixes: []
  });

  const [expandedSection, setExpandedSection] = useState('dept');

  const defaultBulkExample = `# Computer Science Department
Year 1 Sections: A, B, C
Year 2 Sections: A, B
Year 3 Sections: A
Year 1: Programming (4) [A, B], Mathematics (4)
Year 2: Data Structures (4), Algorithms (4)
Year 3: Machine Learning (4), Networking (4)
Teachers: Dr. Smith, Prof. Johnson, Dr. Davis
Rooms: Lab 1, Lab 2, Room A`;

  // Initial fetch
  useEffect(() => {
    getConfig().then(res => {
      setConfig(res.data);
      if (!res.data.department && res.data.teachers?.length === 0) {
        setBulkText(defaultBulkExample);
        // Also sync it to the interactive config so they have a starting point
        try {
          setConfig(parseBulkConfig(defaultBulkExample));
        } catch(e) {}
      } else {
        setBulkText(stringifyConfig(res.data));
      }
    }).catch(() => setError("Failed to load initial configuration"));
  }, []);

  const handleModeSwitch = (mode) => {
    if (mode === 'bulk') {
      setBulkText(stringifyConfig(config));
    } else {
      try {
        const parsed = parseBulkConfig(bulkText);
        setConfig(parsed);
      } catch (err) {
        setError("Warning: Some bulk input could not be parsed correctly.");
      }
    }
    setInputMode(mode);
  };

  const handleSave = async () => {
    setSaveStatus('saving');
    setError(null);
    try {
      await updateConfig(config);
      setSaveStatus('saved');
      setIsDirty(false);
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (err) {
      setSaveStatus('error');
      setError("Failed to save changes. Please try again.");
    }
  };

  const updateConfigState = (updater) => {
    setConfig(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setIsDirty(true);
      return next;
    });
  };

  const handleGenerate = async () => {
    try {
      setLoading(true);
      setError(null);
      setGenerated(null);
      // Sync bulk text if in bulk mode
      let finalConfig = config;
      if (inputMode === 'bulk') {
        finalConfig = parseBulkConfig(bulkText);
      }
      await updateConfig(finalConfig);
      const res = await generateTimetable(finalConfig);
      setGenerated({ id: res.data.id || 'temp' });
      
      if (!res.data.id) {
        localStorage.setItem('temp_timetable', JSON.stringify({ 
          department: finalConfig.department, 
          timetable: res.data.result,
          timestamp: new Date().toISOString()
        }));
        navigate('/result/temp');
      } else {
        navigate(`/result/${res.data.id}`);
      }
      
      // Notify parent to refresh the HistoryBar
      if (onGenerated) onGenerated();
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.message || "Generation failed. Please check constraints.");
      setLoading(false);
    }
  };

  const addItem = (type, year = null) => {
    updateConfigState(prev => {
      const next = { ...prev };
      if (type === 'subject') {
        if (!next.subjects[year]) next.subjects[year] = [];
        next.subjects[year].push({ id: `sub-${Date.now()}-${Math.random()}`, name: '', load: 4 });
      } else if (type === 'teacher') {
        next.teachers.push({ id: `teacher-${Date.now()}-${Math.random()}`, name: '', subjects: [] });
      } else if (type === 'classroom') {
        next.classrooms.push({ id: `room-${Date.now()}-${Math.random()}`, name: '' });
      }
      return next;
    });
  };

  const removeItem = (type, id, year = null) => {
    updateConfigState(prev => {
      const next = { ...prev };
      if (type === 'subject') {
        next.subjects[year] = next.subjects[year].filter(s => s.id !== id);
      } else if (type === 'teacher') {
        next.teachers = next.teachers.filter(t => t.id !== id);
      } else if (type === 'classroom') {
        next.classrooms = next.classrooms.filter(c => c.id !== id);
      }
      return next;
    });
  };

  const updateItem = (type, id, field, value, year = null) => {
    updateConfigState(prev => {
      const next = { ...prev };
      if (type === 'subject') {
        const sub = next.subjects[year].find(s => s.id === id);
        if (sub) sub[field] = value;
      } else if (type === 'teacher') {
        const teacher = next.teachers.find(t => t.id === id);
        if (teacher) teacher[field] = value;
      } else if (type === 'classroom') {
        const room = next.classrooms.find(c => c.id === id);
        if (room) room[field] = value;
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-6 pb-48">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">System Configuration</h1>
            <div className="flex items-center gap-4 mt-4">
              <button 
                onClick={() => handleModeSwitch('interactive')}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${inputMode === 'interactive' ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}
              >
                Interactive
              </button>
              <button 
                onClick={() => handleModeSwitch('bulk')}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${inputMode === 'bulk' ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}
              >
                Bulk Mode
              </button>
            </div>
          </div>
          <button 
            onClick={handleGenerate} 
            disabled={loading}
            className={`flex items-center gap-2 px-8 py-4 rounded-2xl font-black transition-all ${
              loading
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-primary-600 text-white shadow-2xl shadow-primary-600/30 hover:scale-105 active:scale-95'
            }`}
          >
            <Wand2 size={24} /> {loading ? 'Computing...' : 'Generate Timetable'}
          </button>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl flex items-center gap-3 mb-8"
          >
            <AlertCircle size={20} />
            <span className="font-medium">{error}</span>
          </motion.div>
        )}

        {generated && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-4 bg-green-50 border border-green-100 text-green-700 rounded-2xl flex items-center justify-between gap-3 mb-8"
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 size={20} className="text-green-500" />
              <span className="font-bold">Timetable generated! Opened in a new tab.</span>
            </div>
            <a
              href={`/result/${generated.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-black text-green-700 underline hover:text-green-800"
            >
              Open again ↗
            </a>
          </motion.div>
        )}

        {inputMode === 'bulk' ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="premium-card p-8 bg-white shadow-xl min-h-[500px] flex flex-col">
            <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
              <BookOpen className="text-primary-600" /> Uninterrupted Bulk Editor
            </h2>
            <p className="text-sm text-slate-500 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100 italic">
              Use # for Department, Year X Sections: for sections, Year X: for subjects, Teachers: for faculty. 
              Example: Year 1 Sections: 3 or A, B, C
              Example: Year 1: Maths (4) [A, B], Physics (4)
            </p>
            <textarea 
              className="flex-1 w-full p-8 bg-slate-900 text-primary-50 rounded-2xl font-mono text-lg leading-relaxed focus:ring-4 focus:ring-primary-500/20 outline-none shadow-inner min-h-[400px]"
              spellCheck="false"
              value={bulkText}
              onChange={(e) => {
                setBulkText(e.target.value);
                setIsDirty(true);
              }}
              placeholder="# Computer Science Department&#10;Year 1 Sections: A, B, C&#10;Year 1: Programming (4) [A, B], Mathematics (4)&#10;Year 2: Data Structures (4), Algorithms (4)&#10;Teachers: Dr. Smith, Prof. Johnson&#10;Rooms: Lab 1, Lab 2"
            />
          </motion.div>
        ) : (
          <div className="space-y-4">
            <Section id="dept" title="Department Identity" icon={Building2} expandedSection={expandedSection} setExpandedSection={setExpandedSection}>
              <input 
                type="text" 
                placeholder="e.g. Mechanical Engineering"
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all text-lg font-medium"
                value={config.department}
                onChange={(e) => updateConfigState({...config, department: e.target.value})}
              />
            </Section>

            <Section id="subjects" title="Subjects & Curriculum" icon={BookOpen} expandedSection={expandedSection} setExpandedSection={setExpandedSection}>
              {[1, 2, 3].map(yr => (
                <div key={yr} className="mb-8 last:mb-0">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-bold text-slate-800 flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-primary-600 text-white flex items-center justify-center text-sm shadow-lg shadow-primary-600/20">{yr}</span>
                      Year {yr}
                    </h4>
                    <button onClick={() => addItem('subject', yr)} className="text-primary-600 hover:text-primary-700 text-sm font-bold flex items-center gap-1 bg-primary-50 px-3 py-1.5 rounded-lg transition-colors">
                      <Plus size={16} /> Add Subject
                    </button>
                  </div>
                  <div className="space-y-3">
                    <AnimatePresence mode="popLayout">
                      {(config.subjects[yr] || []).map(sub => (
                        <motion.div key={sub.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="flex gap-3">
                          <input 
                            type="text" 
                            placeholder="Subject Name"
                            className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-primary-400"
                            value={sub.name}
                            onChange={(e) => updateItem('subject', sub.id, 'name', e.target.value, yr)}
                          />
                          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 group">
                            <span className="text-xs text-slate-400 font-bold mr-2">LOAD</span>
                            <input 
                              type="number" 
                              className="w-12 bg-transparent outline-none text-center font-bold text-slate-700"
                              value={sub.load}
                              onChange={(e) => updateItem('subject', sub.id, 'load', parseInt(e.target.value) || 0, yr)}
                            />
                          </div>
                          <button onClick={() => removeItem('subject', sub.id, yr)} className="p-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors">
                            <Trash2 size={18} />
                          </button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              ))}
            </Section>

            <Section id="teachers" title="Faculty Members" icon={Users} expandedSection={expandedSection} setExpandedSection={setExpandedSection}>
              <div className="grid gap-4">
                <AnimatePresence mode="popLayout">
                  {config.teachers.map(teacher => (
                    <motion.div key={teacher.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="p-5 border border-slate-200 rounded-2xl bg-slate-50/50 space-y-4">
                      <div className="flex gap-3">
                        <input 
                          type="text" 
                          placeholder="Professor Name"
                          className="flex-1 p-3 bg-white border border-slate-200 rounded-xl outline-none focus:border-primary-400 font-semibold"
                          value={teacher.name}
                          onChange={(e) => updateItem('teacher', teacher.id, 'name', e.target.value)}
                        />
                        <button onClick={() => removeItem('teacher', teacher.id)} className="p-3 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                          <Trash2 size={20} />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[1, 2, 3].flatMap(yr => config.subjects[yr] || []).map(sub => (
                          <button
                            key={sub.id}
                            onClick={() => {
                              const subjects = teacher.subjects.includes(sub.id) ? teacher.subjects.filter(s => s !== sub.id) : [...teacher.subjects, sub.id];
                              updateItem('teacher', teacher.id, 'subjects', subjects);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${teacher.subjects.includes(sub.id) ? 'bg-primary-600 border-primary-700 text-white' : 'bg-white border-slate-200 text-slate-500 hover:border-primary-300'}`}
                          >
                            {sub.name || 'Untitled'}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <button onClick={() => addItem('teacher')} className="w-full p-6 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 hover:border-primary-400 hover:text-primary-600 transition-all flex items-center justify-center gap-2 font-bold">
                  <Plus size={24} /> Add Faculty Member
                </button>
              </div>
            </Section>

            <Section id="rooms" title="Rooms & Venues" icon={School} expandedSection={expandedSection} setExpandedSection={setExpandedSection}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnimatePresence mode="popLayout">
                  {config.classrooms.map(room => (
                    <motion.div key={room.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="Room e.g. B-302"
                        className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-primary-400 font-medium"
                        value={room.name}
                        onChange={(e) => updateItem('classroom', room.id, 'name', e.target.value)}
                      />
                      <button onClick={() => removeItem('classroom', room.id)} className="p-3 text-red-400 hover:bg-red-50 rounded-xl transition-colors">
                        <Trash2 size={18} />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <button onClick={() => addItem('classroom')} className="p-4 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 hover:border-primary-400 hover:text-primary-600 transition-all flex items-center justify-center gap-2 font-bold">
                  <Plus size={20} /> Add Room
                </button>
              </div>
            </Section>

            <Section id="slots" title="Calendar & Time Slots" icon={Clock} expandedSection={expandedSection} setExpandedSection={setExpandedSection}>
              <div className="bg-slate-50 p-6 rounded-2xl space-y-8">
                <div className="flex flex-wrap gap-2">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => {
                    const isActive = config.days?.includes(day);
                    return (
                      <button
                        key={day}
                        onClick={() => {
                          const days = isActive ? config.days.filter(d => d !== day) : [...(config.days || []), day];
                          updateConfigState({...config, days});
                        }}
                        className={`px-5 py-2.5 rounded-xl font-bold border transition-all ${isActive ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-400'}`}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <AnimatePresence mode="popLayout">
                    {(config.slots || []).map((slot, idx) => (
                      <motion.div key={idx} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex gap-2">
                        <input 
                          type="text" 
                          value={slot}
                          className="flex-1 p-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700"
                          onChange={(e) => {
                            const newSlots = [...config.slots];
                            newSlots[idx] = e.target.value;
                            updateConfigState({...config, slots: newSlots});
                          }}
                        />
                        <button onClick={() => updateConfigState({...config, slots: config.slots.filter((_, i) => i !== idx)})} className="p-3 text-red-300 hover:text-red-500 rounded-xl"><Trash2 size={16} /></button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  <button onClick={() => updateConfigState({...config, slots: [...(config.slots || []), '00:00 - 00:00']})} className="p-3 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 font-bold">+ New Slot</button>
                </div>
              </div>
            </Section>
          </div>
        )}
      </div>

      {/* Sticky Save Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-6 bg-white/90 backdrop-blur-xl border-t border-slate-200 shadow-2xl z-50">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className={`w-3 h-3 rounded-full ${isDirty ? 'bg-amber-500 animate-pulse' : 'bg-green-500'}`} />
            <span className="font-bold text-slate-600">
              {isDirty ? 'Unsaved changes' : 'All changes saved'}
            </span>
            {saveStatus === 'saving' && <span className="flex items-center gap-2 text-primary-600 font-bold ml-4"><Loader2 size={16} className="animate-spin" /> Committing...</span>}
            {saveStatus === 'saved' && <span className="flex items-center gap-2 text-green-600 font-bold ml-4"><CheckCircle2 size={16} /> Success</span>}
          </div>
          <button 
            disabled={!isDirty || saveStatus === 'saving'}
            onClick={() => {
              if (inputMode === 'bulk') {
                try {
                  const parsed = parseBulkConfig(bulkText);
                  setConfig(parsed);
                  updateConfig(parsed).then(() => {
                    setSaveStatus('saved');
                    setIsDirty(false);
                    setTimeout(() => setSaveStatus('idle'), 3000);
                  });
                } catch (err) {
                  setError("Parse failed");
                }
              } else {
                handleSave();
              }
            }}
            className={`flex items-center gap-2 px-10 py-4 rounded-2xl font-black text-lg transition-all ${!isDirty ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : 'bg-green-600 text-white shadow-xl hover:scale-105 active:scale-95'}`}
          >
            <Save size={24} /> Commit Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
