import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Shield, Building2, LogOut, Edit2, Check, X, Lock, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { updateProfile, changePassword } from '../services/api';

const AccountPage = ({ user, onLogout, onUpdateUser }) => {
  const navigate = useNavigate();
  
  // Profile State
  const [isEditingName, setIsEditingName] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password State
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Logout State
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-xl font-bold text-slate-500">Please log in to view account details.</div>
      </div>
    );
  }

  const handleSaveProfile = async () => {
    if (!editName.trim()) return;
    setIsSavingProfile(true);
    setProfileMsg({ type: '', text: '' });
    try {
      const res = await updateProfile({ name: editName });
      const { token, user: updatedUser } = res.data;
      localStorage.setItem('timetable_token', token);
      localStorage.setItem('timetable_user', JSON.stringify(updatedUser));
      onUpdateUser(updatedUser);
      setIsEditingName(false);
      setProfileMsg({ type: 'success', text: 'Profile updated successfully!' });
      setTimeout(() => setProfileMsg({ type: '', text: '' }), 3000);
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.response?.data?.message || 'Failed to update profile.' });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      return setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
    }

    if (passwordData.newPassword.length < 6) {
      return setPasswordMsg({ type: 'error', text: 'Password must be at least 6 characters long.' });
    }

    setIsSavingPassword(true);
    try {
      const res = await changePassword({ 
        oldPassword: passwordData.oldPassword, 
        newPassword: passwordData.newPassword 
      });
      setPasswordMsg({ type: 'success', text: res.data.message });
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setPasswordMsg({ type: '', text: '' }), 3000);
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.response?.data?.message || 'Failed to change password.' });
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-16 px-6">
      <div className="max-w-2xl mx-auto space-y-8">
        
        {/* Profile Card */}
        <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-200">
          <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-8">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 bg-primary-100 text-primary-600 rounded-2xl flex items-center justify-center">
                <User size={48} />
              </div>
              <div>
                <h1 className="text-3xl font-black text-slate-900">Your Account</h1>
                <p className="text-slate-500 font-medium mt-1">Manage your profile and settings</p>
              </div>
            </div>
          </div>

          {profileMsg.text && (
            <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 font-semibold text-sm ${profileMsg.type === 'error' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>
              {profileMsg.type === 'error' ? <AlertCircle size={20} /> : <Check size={20} />}
              {profileMsg.text}
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="p-3 bg-white shadow-sm rounded-xl text-slate-400">
                <User size={20} />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Username</p>
                {isEditingName ? (
                  <div className="flex items-center gap-2 mt-1">
                    <input 
                      type="text" 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-primary-400 font-semibold text-slate-800"
                      autoFocus
                    />
                    <button onClick={handleSaveProfile} disabled={isSavingProfile} className="p-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
                      <Check size={18} />
                    </button>
                    <button onClick={() => { setIsEditingName(false); setEditName(user.name); }} className="p-2 bg-slate-200 text-slate-600 rounded-lg hover:bg-slate-300">
                      <X size={18} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between mt-1">
                    <p className="font-semibold text-slate-800">{user.name}</p>
                    <button onClick={() => setIsEditingName(true)} className="text-primary-600 hover:text-primary-700 text-sm font-bold flex items-center gap-1">
                      <Edit2 size={14} /> Edit
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="p-3 bg-white shadow-sm rounded-xl text-slate-400">
                <Mail size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Email Address</p>
                <p className="font-semibold text-slate-800 mt-1">{user.email || 'demo.user@timetable.ai'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Security Card */}
        <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-200">
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
            <div className="p-3 bg-slate-100 rounded-xl text-slate-600">
              <Lock size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Security</h2>
              <p className="text-sm text-slate-500 font-medium">Update your password to keep your account secure.</p>
            </div>
          </div>

          {passwordMsg.text && (
            <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 font-semibold text-sm ${passwordMsg.type === 'error' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>
              {passwordMsg.type === 'error' ? <AlertCircle size={20} /> : <Check size={20} />}
              {passwordMsg.text}
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Current Password</label>
              <input 
                type="password" 
                required
                value={passwordData.oldPassword}
                onChange={(e) => setPasswordData({...passwordData, oldPassword: e.target.value})}
                className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-primary-400 font-medium"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">New Password</label>
                <input 
                  type="password" 
                  required
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                  className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-primary-400 font-medium"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Confirm New Password</label>
                <input 
                  type="password" 
                  required
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                  className="w-full px-4 py-3 mt-1 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-primary-400 font-medium"
                />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={isSavingPassword}
              className="px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors mt-2"
            >
              Update Password
            </button>
          </form>
        </div>

        {/* Logout */}
        <div className="bg-white rounded-3xl p-4 shadow-xl border border-slate-200">
          <button 
            onClick={() => setShowLogoutConfirm(true)}
            className="w-full flex items-center justify-center gap-2 py-4 bg-red-50 text-red-600 font-bold rounded-2xl hover:bg-red-100 transition-colors"
          >
            <LogOut size={20} />
            Log Out of Account
          </button>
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
                  onClick={() => {
                    setShowLogoutConfirm(false);
                    onLogout();
                    navigate('/');
                  }}
                  className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl shadow-lg shadow-red-600/30 hover:bg-red-700 transition-colors"
                >
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default AccountPage;
