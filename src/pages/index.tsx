"use client";

import React, { useState, useEffect } from 'react';
import { 
  Building, Sun, Moon, LogOut, Bell, Shield, ShieldCheck, 
  MapPin, Phone, MessageSquare, ListTodo, Layers, Lock, Unlock, RefreshCcw,
  AlertCircle, Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lead, User, InternalMessage, AuditLog, Notification, UserRole } from '@/types';
import { 
  SEEDED_USERS, SEEDED_LEADS, SEEDED_MESSAGES, 
  SEEDED_NOTIFICATIONS, SEEDED_AUDIT_LOGS 
} from '@/mockData';
import { ManagerDashboard } from '@/components/ManagerDashboard';
import { AgentDashboard } from '@/components/AgentDashboard';
import { RoyTechLogo } from '@/components/SharedComponents';

export default function Home() {
  const [isClient, setIsClient] = useState(false);

  // --- 1. Global CRM State Management (Database Driven) ---
  const [leads, setLeads] = useState<Lead[]>(SEEDED_LEADS);
  const [users, setUsers] = useState<User[]>(SEEDED_USERS);
  const [messages, setMessages] = useState<InternalMessage[]>(SEEDED_MESSAGES);
  const [notifications, setNotifications] = useState<Notification[]>(SEEDED_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(SEEDED_AUDIT_LOGS);
  const [mysqlLogs, setMysqlLogs] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Login credentials input state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // UI state overlays
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(false);

  // --- 2. Synchronize from Relational MySQL Datastore Server via API ---
  const fetchCRMData = async () => {
    try {
      const res = await fetch('/api/db');
      if (res.ok) {
        const data = await res.json();
        if (data.leads) setLeads(data.leads);
        if (data.users) setUsers(data.users);
        if (data.messages) setMessages(data.messages);
        if (data.notifications) setNotifications(data.notifications);
        if (data.audit_logs) setAuditLogs(data.audit_logs);
        if (data.mysql_logs) setMysqlLogs(data.mysql_logs);
      }
    } catch (error) {
      console.error('MySQL database server fetch error', error);
    }
  };

  const dispatchDBMutation = async (action: string, payload: any) => {
    try {
      const res = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.leads) setLeads(data.leads);
        if (data.users) setUsers(data.users);
        if (data.messages) setMessages(data.messages);
        if (data.notifications) setNotifications(data.notifications);
        if (data.audit_logs) setAuditLogs(data.audit_logs);
        if (data.mysql_logs) setMysqlLogs(data.mysql_logs);
      }
    } catch (error) {
      console.error(`Database transaction mutation action failed: ${action}`, error);
    }
  };

  useEffect(() => {
    setIsClient(true);
    fetchCRMData();

    // Recover login session local identifiers
    const localSession = localStorage.getItem('roytech_v2_session');
    if (localSession) {
      try {
        const parsed = JSON.parse(localSession);
        setCurrentUser(parsed);
      } catch (e) {}
    }

    const savedTheme = localStorage.getItem('roytech_v2_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      setTheme(savedTheme);
    }
  }, []);

  // Theme support
  useEffect(() => {
    if (!isClient) return;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('roytech_v2_theme', theme);
  }, [theme, isClient]);

  // Session saving
  useEffect(() => {
    if (!isClient) return;
    if (currentUser) {
      localStorage.setItem('roytech_v2_session', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('roytech_v2_session');
    }
  }, [currentUser, isClient]);

  // --- 4. Authentication Handlers ---
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const trimmedUser = loginUsername.trim().toLowerCase();
    const trimmedPass = loginPassword.trim();

    if (!trimmedUser || !trimmedPass) {
      setLoginError('Credentials cannot be empty.');
      return;
    }

    // Refresh memory pool mapping first to ensure freshly created users log in
    await fetchCRMData();

    const matchedUser = users.find(u => u.username.toLowerCase() === trimmedUser);

    if (!matchedUser) {
      setLoginError('Profile index not registered. Contact Manager Roy Chaudhary.');
      return;
    }

    const expectedPassword = matchedUser.password || 'password123';
    if (trimmedPass !== expectedPassword) {
      setLoginError('Incorrect password security challenge.');
      return;
    }

    if (!matchedUser.active) {
      setLoginError('This sourcing credential is deactivated.');
      return;
    }

    setCurrentUser(matchedUser);
    
    // Dispatch system audit log commit
    const newAudit: AuditLog = {
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      userId: matchedUser.id,
      userName: matchedUser.name,
      role: matchedUser.role,
      action: 'User Authentication Success',
      details: `Authorized role level: ${matchedUser.role}. MySQL transaction pool authenticated.`,
      ipAddress: '157.41.80.3'
    };
    await dispatchDBMutation('add_audit', newAudit);
  };

  const handleLogout = async () => {
    if (currentUser) {
      const newAudit: AuditLog = {
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
        userId: currentUser.id,
        userName: currentUser.name,
        role: currentUser.role,
        action: 'User Session Terminated',
        details: 'Signed out from RoyTech Loan CRM desktop instance.',
        ipAddress: '157.41.80.3'
      };
      await dispatchDBMutation('add_audit', newAudit);
    }
    setCurrentUser(null);
    setLoginUsername('');
    setLoginPassword('');
    setShowNotificationsDrawer(false);
  };

  // --- 5. Global State Mutations ---
  const triggerNewAuditLog = async (
    userId: string, 
    userName: string, 
    role: UserRole, 
    action: string, 
    details: string
  ) => {
    const newAudit: AuditLog = {
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      userId,
      userName,
      role,
      action,
      details,
      ipAddress: '157.41.80.3'
    };
    await dispatchDBMutation('add_audit', newAudit);
  };

  const handleAddLead = async (newLead: Lead) => {
    // Add lead to persistent MySQL tables
    await dispatchDBMutation('add_lead', newLead);

    // Add notification record
    const alertMsg: Notification = {
      id: `notif_${Date.now()}`,
      userId: 'all',
      title: 'New Sourced Lead',
      message: `${newLead.agentName} registered customer file: ${newLead.applicantName} for ₹${newLead.amount.toLocaleString('en-IN')}`,
      type: 'success',
      date: new Date().toISOString().replace('T', ' ').substring(0, 19),
      read: false
    };
    await dispatchDBMutation('add_notification', alertMsg);

    if (currentUser) {
      await triggerNewAuditLog(
        currentUser.id,
        currentUser.name,
        currentUser.role,
        'Create Lead Profile',
        `Logged casing file: ${newLead.applicantName} (Serial: ${newLead.applicationNumber}) for ₹${newLead.amount}`
      );
    }
  };

  const handleUpdateLead = async (updatedLead: Lead) => {
    await dispatchDBMutation('update_lead', updatedLead);

    const originalLead = leads.find(l => l.id === updatedLead.id);
    if (originalLead && originalLead.status !== updatedLead.status) {
      const alertMsg: Notification = {
        id: `notif_${Date.now()}`,
        userId: updatedLead.agentId,
        title: 'Appraisal Stage Transition',
        message: `Case Ref: ${updatedLead.applicantName} has advanced to status: ${updatedLead.status}`,
        type: updatedLead.status === 'Approved' ? 'success' : updatedLead.status === 'Rejected' ? 'warning' : 'info',
        date: new Date().toISOString().replace('T', ' ').substring(0, 19),
        read: false
      };
      await dispatchDBMutation('add_notification', alertMsg);
    }

    if (currentUser) {
      await triggerNewAuditLog(
        currentUser.id,
        currentUser.name,
        currentUser.role,
        'Modified Lead Index',
        `Propagated status/field adjustments inside profile: ${updatedLead.applicantName}. Active State: ${updatedLead.status}.`
      );
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    const target = leads.find(l => l.id === leadId);
    await dispatchDBMutation('delete_lead', { leadId });

    if (currentUser && target) {
      await triggerNewAuditLog(
        currentUser.id,
        currentUser.name,
        currentUser.role,
        'Expunged Lead Portfolio',
        `Permanently purged applicant index: ${target.applicantName} (${target.applicationNumber})`
      );
    }
  };

  const handleAddAgent = async (newAgent: User) => {
    await dispatchDBMutation('add_user', newAgent);

    const alertMsg: Notification = {
      id: `notif_${Date.now()}`,
      userId: 'mgr_1',
      title: 'Credentials Compiled',
      message: `System compiled sourcing log-identity for agent ${newAgent.name}.`,
      type: 'info',
      date: new Date().toISOString().replace('T', ' ').substring(0, 19),
      read: false
    };
    await dispatchDBMutation('add_notification', alertMsg);

    if (currentUser) {
      await triggerNewAuditLog(
        currentUser.id,
        currentUser.name,
        currentUser.role,
        'Provision Users Config',
        `Provisioned credentials login ID: ${newAgent.email} for sourcing.`
      );
    }
  };

  const handleRemoveAgent = async (agentId: string) => {
    const target = users.find(u => u.id === agentId);
    await dispatchDBMutation('remove_user', { userId: agentId });

    if (currentUser && target) {
      await triggerNewAuditLog(
        currentUser.id,
        currentUser.name,
        currentUser.role,
        'Revoked Sourcing Partner',
        `Dissolved partnership & deactivated user login: ${target.name}`
      );
    }
  };

  const handleUpdateAgent = async (updatedAgent: User) => {
    await dispatchDBMutation('update_user', updatedAgent);

    if (currentUser) {
      await triggerNewAuditLog(
        currentUser.id,
        currentUser.name,
        currentUser.role,
        'Configured Royalty Cap',
        `Adjusted payout commission parameters for agent profile: ${updatedAgent.name}`
      );
    }
  };

  const handleSendMessage = async (
    receiverId: string, 
    title: string, 
    content: string, 
    leadId?: string, 
    leadName?: string
  ) => {
    if (!currentUser) return;

    const newMsg: InternalMessage = {
      id: `msg_${Date.now()}`,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      receiverId,
      receiverName: receiverId === 'all' ? 'All Sourcing Partners' : (users.find(u => u.id === receiverId)?.name || 'Agent'),
      title,
      content,
      leadId,
      leadName,
      date: new Date().toISOString().replace('T', ' ').substring(0, 19),
      read: false,
      replies: []
    };

    await dispatchDBMutation('send_message', newMsg);

    const targetNotif: Notification = {
      id: `notif_msg_${Date.now()}`,
      userId: receiverId,
      title: 'New Internal query Sourced',
      message: `${currentUser.name} requested action: "${title}"`,
      type: 'reminder',
      date: new Date().toISOString().replace('T', ' ').substring(0, 19),
      read: false
    };
    await dispatchDBMutation('add_notification', targetNotif);

    await triggerNewAuditLog(
      currentUser.id,
      currentUser.name,
      currentUser.role,
      'Dispatched CRM Message',
      `Transmitted internal communication task note: "${title}" to Target: ${newMsg.receiverName}`
    );
  };

  const handleAddReplyToMessage = async (messageId: string, content: string) => {
    if (!currentUser) return;

    const reply = {
      id: `rep_${Date.now()}`,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      content,
      date: new Date().toISOString().replace('T', ' ').substring(0, 19)
    };

    await dispatchDBMutation('add_reply', { messageId, reply });

    const targetMsg = messages.find(m => m.id === messageId);
    if (targetMsg) {
      const alertMsg: Notification = {
        id: `notif_rep_${Date.now()}`,
        userId: currentUser.role === 'Agent' ? 'mgr_1' : targetMsg.senderId,
        title: 'Communication Thread Update',
        message: `${currentUser.name} posted response under: "${targetMsg.title}"`,
        type: 'info',
        date: new Date().toISOString().replace('T', ' ').substring(0, 19),
        read: false
      };
      await dispatchDBMutation('add_notification', alertMsg);
    }

    await triggerNewAuditLog(
      currentUser.id,
      currentUser.name,
      currentUser.role,
      'Post Message Response',
      `Transmitted query update replies in thread: "${targetMsg?.title}"`
    );
  };

  const handleImportBackup = async (snapshotJSON: string) => {
    try {
      const parsed = JSON.parse(snapshotJSON);
      if (parsed.leads || parsed.users) {
        await dispatchDBMutation('import_backup', parsed);
        if (currentUser) {
          await triggerNewAuditLog(
            currentUser.id,
            currentUser.name,
            currentUser.role,
            'Database Snapshot Restored',
            'Full database recovery synchronized from manager backup payload.'
          );
        }
      }
    } catch (e) {
      alert('Recovery parsing error.');
    }
  };

  const handleTriggerSystemReset = async () => {
    if (confirm('Verify: Purge server datastore and hard-reload pre-compiled SQL default seed? Data entries will reset.')) {
      await dispatchDBMutation('system_reset', {});
      localStorage.removeItem('roytech_v2_session');
      window.location.reload();
    }
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const getUnreadNotifications = () => {
    if (!currentUser) return [];
    return notifications.filter(n => !n.read && (n.userId === 'all' || n.userId === currentUser.id));
  };

  // If server pre-rendering, render empty skeleton or standard visual shell to avoid flashing
  if (!isClient) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="h-6 w-6 rounded-full border-2 border-blue-500 border-t-transparent animate-spin mx-auto"></div>
          <p className="text-xs text-slate-400 font-mono">Loading RoyTech appraisal engine...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 transition-colors duration-300">
      
      {/* --- A. UNSECURED SYSTEM SIGN-IN PAGE --- */}
      {!currentUser ? (
        <div className="min-h-screen flex flex-col justify-center items-center px-4 relative bg-slate-900 overflow-hidden">
          {/* Sourcing Background styling */}
          <div className="absolute inset-0 bg-radial-gradient from-blue-950/40 via-transparent to-transparent"></div>
          
          <div className="w-full max-w-md space-y-6 relative z-10">
            {/* Branding headers banner */}
            <div className="text-center space-y-4 bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl">
              <RoyTechLogo size="lg" className="mx-auto" />
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold tracking-widest text-blue-500 font-mono">Loan CRM v1.0</span>
                <p className="text-xs text-slate-400">Mobile-First Loan Application Appraisal Sourcing Engine</p>
              </div>
            </div>

            {/* Login Credential Form */}
            <div className="bg-white dark:bg-slate-955 border border-slate-205 dark:border-slate-850 rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="border-b dark:border-slate-850 pb-2 flex justify-between items-center bg-slate-50 dark:bg-slate-900 p-1 rounded">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-blue-500" /> SECURE LOGIN PANEL
                </span>
                <span className="text-[9px] font-mono text-blue-600 dark:text-blue-400">Roytech-Auth-v1.0</span>
              </div>

              {loginError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-455 block mb-1">Company Login ID (Email)</label>
                  <input 
                    type="email"
                    required
                    placeholder="you@roytech.com"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-205 dark:border-slate-850 rounded-xl focus:border-blue-500 outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400 font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-455 block mb-1">Session Access Key (Password)</label>
                  <input 
                    type="password"
                    required
                    placeholder="Enter security password key"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-205 dark:border-slate-855 rounded-xl focus:border-blue-500 outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-450"
                  />
                </div>

                <button 
                  type="submit" 
                  className="w-full bg-blue-600 hover:bg-blue-505 text-white font-bold py-2.5 rounded-xl border border-blue-500 shadow-lg shadow-blue-500/10 transition-all text-xs"
                >
                  Verify Access Clearance
                </button>
                <div className="text-center pt-2">
                   <a 
                      href="https://wa.me/919518781414?text=Hello%2C+I+forgot+my+password+for+RoyTech+Loan+CRM.+Please+assist." 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-[10px] text-blue-500 hover:underline font-bold"
                   >
                     Forgot Password? Contact Support
                   </a>
                </div>
              </form>
            </div>

            {/* Footer markers */}
            <div className="text-[10px] text-center text-slate-500 font-mono">
              RoyTech Financial Sol. Ltd • WhatsApp Support: +91 9518781414
            </div>
          </div>
        </div>
      ) : (

        /* --- B. SECURE AUTHORIZED VIEW WITH CORE HEADER --- */
        <div className="min-h-screen flex flex-col">
          {/* Header */}
          <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-955/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-900 transition-colors">
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
              
              {/* Branding and Logo */}
              <div className="flex items-center gap-3">
                <RoyTechLogo size="sm" className="shrink-0" />
                <div className="min-w-0 pl-3 border-l border-slate-200 dark:border-slate-800 hidden sm:block">
                  <h2 className="text-[11px] font-black tracking-widest text-slate-850 dark:text-slate-50 leading-none uppercase">Loan CRM</h2>
                  <p className="text-[8px] text-slate-400 font-mono mt-1 leading-none">{currentUser.role} Sourcing Portal</p>
                </div>
              </div>

              {/* Utility Tools Grid */}
              <div className="flex items-center gap-3">
                {/* Digital Ledger Calendar (Credibility tracker) */}
                <div className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl font-mono text-[10px] text-slate-505 font-bold">
                  <Calendar className="w-3.5 h-3.5 text-blue-500" /> 
                  <span>ISO-2026-06-01</span>
                </div>

                {/* Theme Switcher */}
                <button 
                  onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                  className="p-2 border dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-455 transition-colors"
                >
                  {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
                </button>

                {/* Notifications Bell */}
                <div className="relative">
                  <button 
                    onClick={() => setShowNotificationsDrawer(!showNotificationsDrawer)}
                    className="p-2 border dark:border-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-455 transition-colors"
                  >
                    <Bell className="w-4 h-4" />
                    {getUnreadNotifications().length > 0 && (
                      <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-600 text-white font-black text-[8px] rounded-full flex items-center justify-center animate-bounce">
                        {getUnreadNotifications().length}
                      </span>
                    )}
                  </button>
                </div>

                {/* Sign-out log */}
                <button 
                  onClick={handleLogout}
                  className="p-2 border border-slate-100 dark:border-slate-800 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-955/20 text-slate-500 hover:text-rose-650 transition-colors flex items-center gap-1.5 text-xs font-bold"
                >
                  <LogOut className="w-4 h-4" /> <span className="hidden sm:inline">Logout</span>
                </button>
              </div>

            </div>
          </header>

          {/* Secure Notifications Drawer Widget Overlay */}
          <AnimatePresence>
            {showNotificationsDrawer && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-850 py-3 px-4 shadow-xl z-40 max-h-[250px] overflow-y-auto"
              >
                <div className="max-w-7xl mx-auto flex flex-col space-y-2">
                  <div className="flex justify-between items-center text-xs border-b dark:border-slate-800 pb-1 px-1">
                    <span className="font-bold flex items-center gap-1 text-slate-700 dark:text-slate-350">
                      <Bell className="w-4 h-4" /> Real-time System Alerts
                    </span>
                    <button 
                      onClick={handleMarkAllNotificationsRead}
                      className="text-[10px] text-blue-600 hover:underline"
                    >
                      Dismiss and Clear all
                    </button>
                  </div>

                  <div className="space-y-1.5 divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.filter(n => n.userId === 'all' || n.userId === currentUser.id).length === 0 ? (
                      <p className="text-[10px] p-2 text-slate-400 italic">No system notifications indexed.</p>
                    ) : (
                      notifications.filter(n => n.userId === 'all' || n.userId === currentUser.id).map(n => (
                        <div key={n.id} className="py-2 flex justify-between items-start text-xs font-medium">
                          <div>
                            <span className="font-extrabold text-slate-800 dark:text-slate-200">[{n.title}] </span>
                            <span className="text-slate-500 font-sans">{n.message}</span>
                          </div>
                          <span className="text-[9px] font-mono text-slate-400 pl-4 shrink-0">{n.date.substring(5, 16)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Core Body routing panel */}
          <main className="flex-grow px-4 py-6 md:py-8">
            {currentUser.role === 'Manager' ? (
              <ManagerDashboard 
                manager={currentUser}
                leads={leads}
                onAddLead={handleAddLead}
                onUpdateLead={handleUpdateLead}
                onDeleteLead={handleDeleteLead}
                agents={users.filter(u => u.role === 'Agent')}
                onAddAgent={handleAddAgent}
                onRemoveAgent={handleRemoveAgent}
                onUpdateAgent={handleUpdateAgent}
                messages={messages}
                onSendMessage={handleSendMessage}
                auditLogs={auditLogs}
                onImportBackup={handleImportBackup}
                mysqlLogs={mysqlLogs}
                onRefreshDB={fetchCRMData}
              />
            ) : (
              <AgentDashboard 
                agent={currentUser}
                leads={leads}
                onAddLead={handleAddLead}
                onUpdateLead={handleUpdateLead}
                messages={messages}
                onSendMessage={handleSendMessage}
                onAddReplyToMessage={handleAddReplyToMessage}
              />
            )}
          </main>

          {/* Secure system reset triggers (Bypass settings footer) */}
          <footer className="py-4 border-t border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900 transition-colors">
            <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-3 text-[11px] text-slate-400 leading-none">
              <span className="font-mono">RoyTech Financial Ltd • Sourcing Deck • ISO 2026-06-01</span>
              
              <div className="flex items-center gap-4">
                <button 
                  onClick={handleTriggerSystemReset}
                  className="text-[10px] font-bold text-rose-500 hover:underline flex items-center gap-1"
                >
                  <RefreshCcw className="w-3.5 h-3.5" /> Purge Local Cache & Reload Seeds
                </button>
                <span>WhatsApp Contact Support: <a href="tel:9518781414" className="underline font-bold text-blue-500">9518781414</a></span>
              </div>
            </div>
          </footer>

        </div>
      )}

    </div>
  );
}
