import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Download, Printer, ArrowLeft, Loader2, FileText, ChevronRight } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { getHistoryDetail } from '../services/api';

const Result = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const componentRef = useRef();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id === 'temp') {
      const tempStr = localStorage.getItem('temp_timetable');
      if (tempStr) {
        setData(JSON.parse(tempStr));
        setLoading(false);
      } else {
        navigate('/');
      }
    } else if (id) {
      getHistoryDetail(id).then(res => {
        setData(res.data);
        setLoading(false);
      }).catch(() => {
        navigate('/');
      });
    }
  }, [id, navigate]);

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
  });

  const handleDownloadPDF = () => {
    // html2canvas (used by html2pdf) crashes on Tailwind v4 'oklch' colors.
    // The browser's native PDF generator via the Print dialog is vector-based, selectable, and fully supports modern CSS.
    alert("To save as PDF, please change the 'Destination' to 'Save as PDF' in the print dialog that appears.");
    handlePrint();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-primary-600 mb-4" size={48} />
        <p className="text-slate-500 font-medium text-lg">Loading your timetable...</p>
      </div>
    );
  }

  const { department, timetable } = data;
  const years = [1, 2, 3];
  let days = [];
  let slots = [];
  
  for (let yr of years) {
    if (timetable[yr]) {
      const secs = Object.keys(timetable[yr]);
      if (secs.length > 0) {
        days = Object.keys(timetable[yr][secs[0]]);
        if (days.length > 0) {
          slots = Object.keys(timetable[yr][secs[0]][days[0]]);
          break;
        }
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Navbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/setup')} 
              className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{department}</h1>
              <div className="flex items-center gap-2 text-slate-500 text-sm">
                <span>Timetable Result</span>
                <ChevronRight size={14} />
                <span>Generated on {new Date(data.timestamp).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => handlePrint()} className="px-4 py-2 bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 font-bold rounded-xl flex items-center gap-2 transition-colors">
              <Printer size={18} /> Print Timetable
            </button>
            <button onClick={() => handleDownloadPDF()} className="px-4 py-2 bg-primary-600 text-white shadow-lg shadow-primary-600/30 hover:bg-primary-700 font-bold rounded-xl flex items-center gap-2 transition-all">
              <FileText size={18} /> Download PDF
            </button>
          </div>
        </div>

        {/* Timetable Grids */}
        <div ref={componentRef} className="space-y-12 bg-white p-8 rounded-3xl shadow-sm print:p-0 print:shadow-none">
          {years.map(yr => (
            <div key={yr} className="space-y-8">
              <h2 className="text-2xl font-bold text-slate-800 border-b-2 border-primary-500 pb-2 inline-block">
                Academic Year {yr}
              </h2>
              
              <div className="grid lg:grid-cols-2 gap-8">
                {Object.keys(timetable[yr] || {}).map(sec => (
                  <div key={sec} className="space-y-4">
                    <h3 className="text-lg font-semibold text-primary-700 bg-primary-50 px-4 py-2 rounded-lg inline-block">
                      Section {sec}
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead className="bg-slate-50 text-slate-500 font-bold">
                          <tr>
                            <th className="p-3 border-b border-r border-slate-200">Day \ Time</th>
                            {slots.map(slot => (
                              <th key={slot} className="p-3 border-b border-slate-200 text-center min-w-[120px]">{slot}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {days.map(day => (
                            <tr key={day} className="hover:bg-slate-50/50 transition-colors">
                              <td className="p-3 font-bold text-slate-700 bg-slate-50/30 border-b border-r border-slate-200">{day}</td>
                              {slots.map(slot => {
                                const entry = timetable[yr][sec][day][slot];
                                return (
                                  <td key={slot} className="p-3 border-b border-slate-200 text-center">
                                    {entry ? (
                                      <div className="space-y-1">
                                        <div className="font-bold text-slate-800">{entry.subject?.name}</div>
                                        <div className="text-[10px] text-slate-500 uppercase tracking-wider">{entry.teacher?.name}</div>
                                        <div className="text-[10px] inline-block px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 font-medium">Room {entry.classroom?.name}</div>
                                      </div>
                                    ) : (
                                      <span className="text-slate-300 italic">Free</span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          
          <div className="hidden print:block text-[10px] text-slate-400 text-center mt-12 border-t pt-4">
            Generated by Automated Timetable System • Powered by Backtracking Algorithm
          </div>
        </div>

        {/* Back Button */}
        <div className="text-center pt-8">
            <button 
              onClick={() => navigate('/')}
              className="text-slate-500 hover:text-primary-600 font-medium flex items-center gap-2 mx-auto"
            >
              <ArrowLeft size={18} /> Back to Home
            </button>
        </div>
      </div>
    </div>
  );
};

export default Result;
