import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, UserPlus, Clipboard, CheckCircle, AlertCircle, XCircle, 
  TrendingUp, ArrowUpRight, DollarSign, Filter, Search, Edit, 
  UserCheck, Trash, Share2, MessageSquare, History, ChevronRight, X,
  Plus, Calendar, Mail, Phone, MapPin, Database, Award, Info, FileText, Download, Check, Lock, Unlock
} from 'lucide-react';
import { Lead, LoanType, LeadStatus, User, InternalMessage, AuditLog, Notification, LeadDocument } from '../types';
import { getDefaultDocuments } from '../mockData';
import { DashboardCharts } from './DashboardCharts';
import { 
  exportLeadsToCSV, WhatsAppIntegrationModal, 
  BackupDatabaseModal, DocumentViewerModal 
} from './SharedComponents';
import { MySQLConsole } from './MySQLConsole';

interface ManagerDashboardProps {
  manager: User;
  leads: Lead[];
  onAddLead: (lead: Lead) => void;
  onUpdateLead: (lead: Lead) => void;
  onDeleteLead: (leadId: string) => void;
  agents: User[];
  onAddAgent: (agent: User) => void;
  onRemoveAgent: (agentId: string) => void;
  onUpdateAgent: (agent: User) => void;
  messages: InternalMessage[];
  onSendMessage: (receiverId: string, title: string, content: string, leadId?: string, leadName?: string) => void;
  auditLogs: AuditLog[];
  onImportBackup: (snapshotJSON: string) => void;
  mysqlLogs: Array<{
    id: string;
    timestamp: string;
    type: string;
    message: string;
  }>;
  onRefreshDB: () => void;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  manager,
  leads,
  onAddLead,
  onUpdateLead,
  onDeleteLead,
  agents,
  onAddAgent,
  onRemoveAgent,
  onUpdateAgent,
  messages,
  onSendMessage,
  auditLogs,
  onImportBackup,
  mysqlLogs,
  onRefreshDB
}) => {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'kpi_dashboard' | 'lead_mgmt' | 'agents' | 'payouts' | 'audits' | 'mysql_server'>('kpi_dashboard');

  // Lead sourcing filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [agentFilter, setAgentFilter] = useState('All');

  // Selection states
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activeLeadForAssign, setActiveLeadForAssign] = useState<Lead | null>(null);
  const [activeLeadForStatus, setActiveLeadForStatus] = useState<Lead | null>(null);
  const [activeLeadForWhatsApp, setActiveLeadForWhatsApp] = useState<Lead | null>(null);

  // Modals controls
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [showAddAgentModal, setShowAddAgentModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [docViewerDoc, setDocViewerDoc] = useState<LeadDocument | null>(null);
  const [currentSelectedLeadForDoc, setCurrentSelectedLeadForDoc] = useState<Lead | null>(null);

  // Agent Creation form fields
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentEmail, setNewAgentEmail] = useState('');
  const [newAgentMobile, setNewAgentMobile] = useState('');
  const [newAgentCommRate, setNewAgentCommRate] = useState('0.5');
  const [newAgentPassword, setNewAgentPassword] = useState('password123');

  // Manual Customer Sourcing form fields
  const [formApplicantName, setFormApplicantName] = useState('');
  const [formCoApplicantName, setFormCoApplicantName] = useState('');
  const [formMobile, setFormMobile] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formLoanType, setFormLoanType] = useState<LoanType>('Business Loan');
  const [formAmount, setFormAmount] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formAgentId, setFormAgentId] = useState('');

  // Sourcing workflow state parameters
  const [statusInput, setStatusInput] = useState<LeadStatus>('New Lead');
  const [rejectionNote, setRejectionNote] = useState('');
  const [disbursalValue, setDisbursalValue] = useState('');

  // Communications form fields
  const [showQueryModal, setShowQueryModal] = useState(false);
  const [queryTargetAgent, setQueryTargetAgent] = useState('all');
  const [queryTitle, setQueryTitle] = useState('');
  const [queryContent, setQueryContent] = useState('');
  const [queryRefLead, setQueryRefLead] = useState('');

  // Operational Task Manager state
  const [tasks, setTasks] = useState<{ id: string; title: string; priority: 'High' | 'Medium' | 'Low'; status: 'Pending' | 'Completed'; category: string }[]>(() => {
    const saved = localStorage.getItem('roytech_v2_tasks');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return [
      { id: 'task_1', title: 'Create Sourcing Agent account for the new regional team', priority: 'High', status: 'Pending', category: 'Administrative' },
      { id: 'task_2', title: 'Review under-verification appraisal cases with compliance desk', priority: 'Medium', status: 'Pending', category: 'Audit' },
      { id: 'task_3', title: 'Verify month-end payouts & brokerage slab commissions', priority: 'Low', status: 'Completed', category: 'Payouts' }
    ];
  });
  const [newCustomTaskTitle, setNewCustomTaskTitle] = useState('');
  const [customTaskPriority, setCustomTaskPriority] = useState<'High' | 'Medium' | 'Low'>('High');

  // Synchronise tasks
  React.useEffect(() => {
    localStorage.setItem('roytech_v2_tasks', JSON.stringify(tasks));
  }, [tasks]);

  const handleAddCustomTask = () => {
    if (!newCustomTaskTitle.trim()) return;
    const newTask = {
      id: `task_${Date.now()}`,
      title: newCustomTaskTitle.trim(),
      priority: customTaskPriority,
      status: 'Pending' as const,
      category: 'Administrative'
    };
    setTasks(prev => [...prev, newTask]);
    setNewCustomTaskTitle('');
  };

  const toggleTaskStatus = (taskId: string) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: t.status === 'Pending' ? 'Completed' : 'Pending' } : t));
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  const handleResetAllTasks = () => {
    const defaults = [
      { id: 'task_1', title: 'Create Sourcing Agent account for the new regional team', priority: 'High' as const, status: 'Pending' as const, category: 'Administrative' },
      { id: 'task_2', title: 'Review under-verification appraisal cases with compliance desk', priority: 'Medium' as const, status: 'Pending' as const, category: 'Audit' },
      { id: 'task_3', title: 'Verify month-end payouts & brokerage slab commissions', priority: 'Low' as const, status: 'Completed' as const, category: 'Payouts' }
    ];
    setTasks(defaults);
  };

  // Primary analytical compilation arrays
  const disbursedCases = leads.filter(l => l.status === 'Disbursed');
  const pendingCases = leads.filter(l => l.status === 'Documents Pending' || l.status === 'Under Verification');
  const approvedCases = leads.filter(l => l.status === 'Approved');
  const rejectedCases = leads.filter(l => l.status === 'Rejected');

  const totalSourcedVolume = leads.reduce((sum, l) => sum + l.amount, 0);
  const totalDisbursedVolume = disbursedCases.reduce((sum, l) => sum + l.amount, 0);
  const totalCommissionsPaid = disbursedCases.filter(l => l.commissionPaid).reduce((sum, l) => sum + (l.commissionEarned || 0), 0);
  const totalCommissionsPending = disbursedCases.filter(l => !l.commissionPaid).reduce((sum, l) => sum + (l.commissionEarned || 0), 0);

  // Conversion statistics
  const approvalRate = leads.length ? ((approvedCases.length + disbursedCases.length) / leads.length) * 100 : 0;
  const rejectionRate = leads.length ? (rejectedCases.length / leads.length) * 100 : 0;

  // Sourcing leads list calculation
  const filteredLeads = leads.filter(lead => {
    const matchesSearch = 
      lead.applicantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.applicationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.mobile.includes(searchTerm) ||
      lead.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || lead.status === statusFilter;
    const matchesType = typeFilter === 'All' || lead.loanType === typeFilter;
    const matchesAgent = agentFilter === 'All' || lead.agentId === agentFilter;

    return matchesSearch && matchesStatus && matchesType && matchesAgent;
  });

  // Top Agent sourcing tracker
  const getTopPerformingAgent = (): { name: string; count: number; volume: number } => {
    const scoreMap: Record<string, { count: number; volume: number }> = {};
    leads.forEach(l => {
      if (!scoreMap[l.agentName]) scoreMap[l.agentName] = { count: 0, volume: 0 };
      scoreMap[l.agentName].count += 1;
      if (l.status === 'Disbursed') scoreMap[l.agentName].volume += l.amount;
    });
    let topName = 'N/A';
    let topCount = 0;
    let topVolume = 0;
    Object.entries(scoreMap).forEach(([name, data]) => {
      if (data.volume > topVolume) {
        topName = name;
        topVolume = data.volume;
        topCount = data.count;
      }
    });
    return { name: topName, count: topCount, volume: topVolume };
  };

  const topAgent = getTopPerformingAgent();

  const [showAgentPassword, setShowAgentPassword] = useState<Record<string, boolean>>({});
  const togglePasswordVisibility = (agentId: string) => {
    setShowAgentPassword(prev => ({ ...prev, [agentId]: !prev[agentId] }));
  };

  const handleManagerDocumentUpload = (e: React.ChangeEvent<HTMLInputElement>, lead: Lead, docId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const fileData = event.target?.result as string;
      const updatedDocuments = lead.documents.map(d => 
        d.id === docId 
          ? { ...d, fileData, fileName: file.name, status: 'Uploaded' as const, uploadedAt: new Date().toISOString() } 
          : d
      );
      const updatedLead = { ...lead, documents: updatedDocuments };
      onUpdateLead(updatedLead);
      setSelectedLead(updatedLead);
      setCurrentSelectedLeadForDoc(updatedLead);
    };
    reader.readAsDataURL(file);
  };

  // Agent Creation
  const handleAddAgentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgentName || !newAgentEmail || !newAgentMobile) return;

    const newAgentRecord: User = {
      id: `agt_${Date.now()}`,
      username: newAgentEmail.toLowerCase(),
      name: newAgentName,
      password: newAgentPassword,
      role: 'Agent',
      email: newAgentEmail,
      mobile: newAgentMobile,
      permissions: ['create_lead', 'edit_own_leads'],
      active: true,
      commissionRate: parseFloat(newAgentCommRate),
      createdAt: new Date().toISOString().split('T')[0]
    };

    onAddAgent(newAgentRecord);
    setNewAgentName('');
    setNewAgentEmail('');
    setNewAgentMobile('');
    setNewAgentCommRate('0.5');
    setNewAgentPassword('password123');
    setShowAddAgentModal(false);
    alert(`Success: Sourcing agent created.\nLogin ID: ${newAgentEmail}\nPassword: ${newAgentPassword}`);
  };

  // Direct Lead adding by Manager
  const handleManagerDirectSourcing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formApplicantName || !formMobile || !formAmount || !formLocation || !formAgentId) {
      alert('Kindly fill in all mandatory records.');
      return;
    }

    const assignedAgentObj = agents.find(a => a.id === formAgentId);
    const agentNameSelected = assignedAgentObj ? assignedAgentObj.name : 'Unknown';

    const defaultDocs = getDefaultDocuments(formLoanType, 'Salaried');

    const newLeadRecord: Lead = {
      id: `lead_${Date.now()}`,
      applicationNumber: `ROY-DL-2026-0${leads.length + 1}`,
      applicantName: formApplicantName,
      coApplicantName: formCoApplicantName || undefined,
      mobile: formMobile,
      email: formEmail || 'direct@roytech.com',
      loanType: formLoanType,
      amount: parseFloat(formAmount),
      status: 'New Lead',
      agentId: formAgentId,
      agentName: agentNameSelected,
      date: new Date().toISOString().split('T')[0],
      location: formLocation,
      documents: defaultDocs,
      notes: formNotes || 'Directly logged by Manager Roy Chaudhary.',
      history: [
        {
          id: `h_direct_${Date.now()}`,
          date: new Date().toISOString().replace('T', ' ').substring(0, 19),
          action: 'Lead Created',
          user: manager.name,
          role: 'Manager',
          notes: `Direct casing entry allocated to Sourcing Agent: ${agentNameSelected}.`
        }
      ]
    };

    onAddLead(newLeadRecord);
    setFormApplicantName('');
    setFormCoApplicantName('');
    setFormAmount('');
    setFormMobile('');
    setFormEmail('');
    setFormLocation('');
    setFormNotes('');
    setFormAgentId('');
    setShowAddLeadModal(false);
  };

  // Lead Assign re-allocation
  const handleLeadReallocation = (lead: Lead, targetAgentId: string) => {
    const selectedAgent = agents.find(a => a.id === targetAgentId);
    if (!selectedAgent) return;

    const modifiedLead: Lead = {
      ...lead,
      agentId: targetAgentId,
      agentName: selectedAgent.name,
      history: [
        ...lead.history,
        {
          id: `h_reall_${Date.now()}`,
          date: new Date().toISOString().replace('T', ' ').substring(0, 19),
          action: 'Sourcing Reassigned',
          user: manager.name,
          role: 'Manager',
          notes: `Lead sourcing responsibility re-allocated from ${lead.agentName} to ${selectedAgent.name}.`
        }
      ]
    };

    onUpdateLead(modifiedLead);
    setSelectedLead(modifiedLead);
    setActiveLeadForAssign(null);
  };

  // Sourcing workflow execution (Disbursement / Rejection parameters)
  const handleWorkflowStatusUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLeadForStatus) return;

    let historyMessage = `Status modified from ${activeLeadForStatus.status} to ${statusInput}.`;
    let rejectionReasonText: string | undefined = undefined;
    let finalDisbursedAmount: number | undefined = undefined;
    let finalDisbursementDate: string | undefined = undefined;
    let agentCommissionEarned: number | undefined = undefined;

    if (statusInput === 'Rejected') {
      if (!rejectionNote.trim()) {
        alert('Please specify the file rejection criteria note.');
        return;
      }
      rejectionReasonText = rejectionNote;
      historyMessage += ` Rejection note: ${rejectionNote}`;
    }

    if (statusInput === 'Disbursed') {
      const disbAmount = parseFloat(disbursalValue) || activeLeadForStatus.amount;
      if (!disbAmount || disbAmount <= 0) {
        alert('Disbursal ledger value required.');
        return;
      }
      finalDisbursedAmount = disbAmount;
      finalDisbursementDate = new Date().toISOString().split('T')[0];
      
      // Look up target agent commission yield rate
      const sourcingAgentObj = agents.find(a => a.id === activeLeadForStatus.agentId);
      const sourcingCommRate = sourcingAgentObj ? sourcingAgentObj.commissionRate : 0.5;
      agentCommissionEarned = disbAmount * (sourcingCommRate / 100);

      historyMessage += ` Sourcing ledger registered. Closed case at exact value ₹${disbAmount.toLocaleString('en-IN')}.`;
    }

    const modifiedLead: Lead = {
      ...activeLeadForStatus,
      status: statusInput,
      rejectionReason: rejectionReasonText,
      disbursementAmount: finalDisbursedAmount,
      disbursementDate: finalDisbursementDate,
      commissionEarned: agentCommissionEarned || activeLeadForStatus.commissionEarned,
      history: [
        ...activeLeadForStatus.history,
        {
          id: `h_status_${Date.now()}`,
          date: new Date().toISOString().replace('T', ' ').substring(0, 19),
          action: statusInput === 'Approved' ? 'Lead Approved' : statusInput === 'Disbursed' ? 'Lead Disbursed' : 'Lead Status Update',
          user: manager.name,
          role: 'Manager',
          notes: historyMessage
        }
      ]
    };

    onUpdateLead(modifiedLead);
    setSelectedLead(modifiedLead);
    setActiveLeadForStatus(null);
    setRejectionNote('');
    setDisbursalValue('');
  };

  // Toggle Payout closure status
  const handleCommissionToggle = (lead: Lead) => {
    const updatedLead: Lead = {
      ...lead,
      commissionPaid: !lead.commissionPaid,
      history: [
        ...lead.history,
        {
          id: `h_payout_${Date.now()}`,
          date: new Date().toISOString().replace('T', ' ').substring(0, 19),
          action: 'Payout Status Update',
          user: manager.name,
          role: 'Manager',
          notes: !lead.commissionPaid ? 'Commission payment closed manually inside accounting.' : 'Commission payment recalled inside accounting.'
        }
      ]
    };
    onUpdateLead(updatedLead);
    if (selectedLead && selectedLead.id === lead.id) {
      setSelectedLead(updatedLead);
    }
  };

  // Sourcing Query Transmission
  const handleTransmitQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryTitle || !queryContent) return;

    let refLeadObj = leads.find(l => l.id === queryRefLead);
    onSendMessage(
      queryTargetAgent,
      queryTitle,
      queryContent,
      queryRefLead || undefined,
      refLeadObj?.applicantName || undefined
    );

    setQueryTitle('');
    setQueryContent('');
    setQueryRefLead('');
    setShowQueryModal(false);
    alert('CRM Communication transmitted to Sourcing Agents!');
  };

  const getStatusColor = (status: LeadStatus) => {
    switch (status) {
      case 'New Lead': return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/50';
      case 'Contacted': return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900/50';
      case 'Documents Pending': return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50 animate-pulse';
      case 'Under Verification': return 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-400 dark:border-pink-900/50';
      case 'Approved': return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50';
      case 'Rejected': return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/50';
      case 'Disbursed': return 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-400 dark:border-cyan-900/50';
      default: return 'bg-slate-50 text-slate-700 border-slate-250 dark:bg-slate-800 dark:text-slate-350';
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-1">
      {/* 1. Header with custom command bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 md:p-6 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-3xl text-white shadow-lg relative overflow-hidden">
        {/* Background ambient gradient loops */}
        <div className="absolute inset-y-0 right-0 w-80 bg-radial-gradient from-blue-500/15 via-transparent to-transparent pointer-events-none"></div>

        <div className="space-y-1 relative z-10">
          <span className="text-[10px] uppercase font-semibold text-blue-400 tracking-widest flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Manager Authority Desk
          </span>
          <h1 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2">
            Welcome, Manager {manager.name}!
          </h1>
          <p className="text-xs text-slate-400">
            Audit general disbursements, assign portfolios, and communicate parameters. Sourced Phone: {manager.mobile}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 relative z-10 self-start md:self-center">
          <button 
            onClick={() => setShowQueryModal(true)}
            className="px-3.5 py-2 text-xs font-bold border border-slate-700 rounded-xl hover:bg-slate-850 text-slate-300 flex items-center gap-1.5"
          >
            <MessageSquare className="w-4 h-4" /> Send CRM Task
          </button>
          <button 
            onClick={() => setShowAddLeadModal(true)}
            className="px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg border border-blue-500 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Direct Sourcing
          </button>
        </div>
      </div>

      {/* 2. Manager navigation deck */}
      <div className="flex flex-wrap border-b border-slate-100 dark:border-slate-800 gap-1.5">
        <button 
          onClick={() => { setActiveTab('kpi_dashboard'); setSelectedLead(null); }}
          className={`py-2 px-4 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'kpi_dashboard' 
              ? 'border-blue-600 text-blue-600 dark:text-blue-400' 
              : 'border-transparent text-slate-450 dark:text-slate-400 hover:text-slate-800'
          }`}
        >
          Sourcing Analytics
        </button>
        <button 
          onClick={() => { setActiveTab('lead_mgmt'); }}
          className={`py-2 px-4 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'lead_mgmt' 
              ? 'border-blue-600 text-blue-600 dark:text-blue-400' 
              : 'border-transparent text-slate-450 dark:text-slate-400 hover:text-slate-800'
          }`}
        >
          Lead Manage Portfolio ({filteredLeads.length})
        </button>
        <button 
          onClick={() => { setActiveTab('agents'); setSelectedLead(null); }}
          className={`py-2 px-4 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'agents' 
              ? 'border-blue-600 text-blue-600 dark:text-blue-400' 
              : 'border-transparent text-slate-450 dark:text-slate-400 hover:text-slate-800'
          }`}
        >
          Agents Directory ({agents.length})
        </button>
        <button 
          onClick={() => { setActiveTab('payouts'); setSelectedLead(null); }}
          className={`py-2 px-4 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'payouts' 
              ? 'border-blue-600 text-blue-600 dark:text-blue-400' 
              : 'border-transparent text-slate-450 dark:text-slate-400 hover:text-slate-800'
          }`}
        >
          Financial Payout Ledgers
        </button>
        <button 
          onClick={() => { setActiveTab('audits'); setSelectedLead(null); }}
          className={`py-2 px-4 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'audits' 
              ? 'border-blue-600 text-blue-600 dark:text-blue-400' 
              : 'border-transparent text-slate-450 dark:text-slate-400 hover:text-slate-800'
          }`}
        >
          Audits & Recovery Logs
        </button>
        <button 
          onClick={() => { setActiveTab('mysql_server'); setSelectedLead(null); }}
          className={`py-2 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
            activeTab === 'mysql_server' 
              ? 'border-blue-600 text-blue-600 dark:text-blue-400' 
              : 'border-transparent text-slate-450 dark:text-slate-400 hover:text-slate-800'
          }`}
        >
          <Database className="w-3.5 h-3.5" /> MySQL Server Console
        </button>
      </div>

      {/* 3. Render View based on Tab selected */}
      <AnimatePresence mode="wait">
        {/* TAB 1: KPI Dashboard Sourcing */}
        {activeTab === 'kpi_dashboard' && (
          <motion.div 
            key="kpi_dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="space-y-6"
          >
            {/* Primary KPI Metrics Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4">
              {/* Total Active Leads Sourced */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                <span className="text-[10px] font-bold text-slate-450 dark:text-slate-500 uppercase tracking-wider block">Total Active Leads</span>
                <div className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 font-mono mt-1">{leads.length}</div>
                <p className="text-[9px] text-slate-400 mt-0.5">Sourcing Value: ₹{(totalSourcedVolume / 10000000).toFixed(1)} Cr</p>
              </div>

              {/* Disbursed Cases */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                <span className="text-[10px] font-bold text-cyan-650 dark:text-cyan-500 uppercase tracking-wider block">Disbursed Cases</span>
                <div className="text-xl md:text-2xl font-black text-cyan-650 dark:text-cyan-500 font-mono mt-1">{disbursedCases.length}</div>
                <p className="text-[9px] text-slate-400 mt-0.5">Disbursed: ₹{(totalDisbursedVolume / 100000).toFixed(1)} L</p>
              </div>

              {/* Pending Verification cases */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                <span className="text-[10px] font-bold text-amber-650 dark:text-amber-500 uppercase tracking-wider block">Under Appraisal</span>
                <div className="text-xl md:text-2xl font-black text-amber-650 dark:text-amber-500 font-mono mt-1">{pendingCases.length}</div>
                <p className="text-[9px] text-slate-400 mt-0.5">Active compliance checks</p>
              </div>

              {/* Conversion and success quotients */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase tracking-wider block">Approval Quotient</span>
                <div className="text-xl md:text-2xl font-black text-emerald-600 dark:text-emerald-550 font-mono mt-1">{approvalRate.toFixed(1)}%</div>
                <p className="text-[9px] text-slate-400 mt-0.5">Rejection Rate: {rejectionRate.toFixed(1)}%</p>
              </div>

              {/* Top performer sourcing agent */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs lg:col-span-1 col-span-2 relative overflow-hidden bg-gradient-to-b from-blue-50/20 via-transparent to-transparent">
                <div className="absolute right-2.5 top-2">
                  <Award className="w-5 h-5 text-blue-500 animate-bounce" />
                </div>
                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider block font-sans">Top Champion Partner</span>
                <div className="text-base font-black truncate text-slate-800 dark:text-slate-150 mt-1">{topAgent.name}</div>
                <p className="text-[9px] text-slate-400 mt-0.5">Disbused cases: ₹{(topAgent.volume / 100000).toFixed(1)} L</p>
              </div>
            </div>

            {/* Render interactive Charts Module */}
            <DashboardCharts leads={leads} />

            {/* Dynamic Tasks & Sourcing Directives */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-1 space-y-3 border-b md:border-b-0 md:border-r border-slate-100 dark:border-slate-800 pb-4 md:pb-0 md:pr-6">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 rounded-xl">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-850 dark:text-slate-50">Operations Planner</h4>
                    <p className="text-[10px] text-slate-400">Track task instructions</p>
                  </div>
                </div>
                
                <p className="text-xs text-slate-500 leading-relaxed font-sans">
                  Ensure high-priority compliance parameters are configured. Add tasks to allocate, authorize sourcing teams, or track active audits.
                </p>

                {/* Add Task Quick Form */}
                <div className="space-y-2 pt-2">
                  <span className="text-[9px] uppercase font-bold text-slate-450 dark:text-slate-500 tracking-wide block font-mono">Create Custom Directive</span>
                  <div className="flex gap-1">
                    <input 
                      type="text"
                      placeholder="e.g. Verify payroll entries..."
                      value={newCustomTaskTitle}
                      onChange={(e) => setNewCustomTaskTitle(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleAddCustomTask(); }}
                      className="flex-1 text-xs px-2.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-150 rounded-lg outline-none focus:border-blue-500"
                    />
                    <button 
                      onClick={handleAddCustomTask}
                      className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex gap-2 items-center">
                    <span className="text-[9px] text-slate-450 uppercase font-mono tracking-wider block">Priority:</span>
                    <label className="inline-flex items-center gap-1 text-[9px] font-bold cursor-pointer text-rose-500">
                      <input type="radio" name="prio" checked={customTaskPriority === 'High'} onChange={() => setCustomTaskPriority('High')} className="accent-rose-500 h-2.5 w-2.5" /> High
                    </label>
                    <label className="inline-flex items-center gap-1 text-[9px] font-bold cursor-pointer text-amber-550">
                      <input type="radio" name="prio" checked={customTaskPriority === 'Medium'} onChange={() => setCustomTaskPriority('Medium')} className="accent-amber-500 h-2.5 w-2.5" /> Med
                    </label>
                    <label className="inline-flex items-center gap-1 text-[9px] font-bold cursor-pointer text-blue-550">
                      <input type="radio" name="prio" checked={customTaskPriority === 'Low'} onChange={() => setCustomTaskPriority('Low')} className="accent-blue-500 h-2.5 w-2.5" /> Low
                    </label>
                  </div>
                </div>
              </div>

              {/* Task items list */}
              <div className="md:col-span-2 space-y-3">
                <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-150 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide font-mono">Active Administrative Duties ({tasks.filter(t => t.status === 'Pending').length})</span>
                  <button 
                    onClick={handleResetAllTasks}
                    className="text-[9px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Reload Default Templates
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[220px] overflow-y-auto pr-1">
                  {tasks.map(task => (
                    <div key={task.id} className="py-2.5 flex items-start justify-between gap-3 group">
                      <div className="flex items-start gap-2.5">
                        <button 
                          onClick={() => toggleTaskStatus(task.id)}
                          className={`mt-0.5 p-0.5 rounded border transition-colors ${
                            task.status === 'Completed' 
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-500' 
                              : 'border-slate-300 dark:border-slate-700 hover:border-blue-500 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3 block stroke-[3px]" />
                        </button>
                        <div>
                          <p className={`text-xs font-semibold ${task.status === 'Completed' ? 'line-through text-slate-400 dark:text-slate-650' : 'text-slate-750 dark:text-slate-100'}`}>
                            {task.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`px-1.5 py-0.5 text-[8px] font-bold tracking-wide rounded-md uppercase ${
                              task.priority === 'High' 
                                ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/30' 
                                : task.priority === 'Medium'
                                ? 'bg-amber-50 text-amber-600 dark:bg-amber-955/30'
                                : 'bg-blue-550 text-blue-600 dark:bg-blue-950/30'
                            }`}>
                              {task.priority} Priority
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono italic">{task.category}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-center">
                        {task.id === 'task_1' && task.status === 'Pending' && (
                          <button 
                            onClick={() => {
                              setActiveTab('agents');
                              setShowAddAgentModal(true);
                            }}
                            className="px-2.5 py-1 text-[10px] font-black bg-blue-600 hover:bg-blue-500 text-white rounded-lg shadow-sm transition-colors"
                          >
                            Create Agent Now
                          </button>
                        )}
                        <button 
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 md:opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {tasks.length === 0 && (
                    <div className="text-center py-6 text-slate-400 space-y-1">
                      <p className="text-xs font-semibold font-mono">No active task directives found.</p>
                      <p className="text-[10px]">Operations planner is fully clear. Excellent workflow!</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Sourcing Report Exports bar */}
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div className="space-y-0.5">
                <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100">Export Sourcing Reports and Financial Ledgers</h5>
                <p className="text-[10px] text-slate-400">Export active CRM profiles as raw CSV tables compatible with Microsoft Excel, or print directly.</p>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <button 
                  onClick={() => exportLeadsToCSV(leads)}
                  className="px-4 py-2 bg-white hover:bg-slate-100 dark:bg-slate-800 text-slate-705 dark:text-slate-200 border border-slate-205 dark:border-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 flex-1 md:flex-none transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Export to Excel
                </button>
                <button 
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex-1 md:flex-none"
                >
                  Print Sourcing Audit PDF
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: Lead Management Registry */}
        {activeTab === 'lead_mgmt' && (
          <motion.div 
            key="lead_mgmt"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Left 2 Columns: Lead Pipeline allocation and filters */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 md:p-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-105 mb-4 flex items-center justify-between">
                  <span>General lead allocation registry</span>
                  <span className="text-xs text-slate-400 font-normal font-mono">{filteredLeads.length} leads matching filter</span>
                </h3>

                {/* Sourcing Filters panel */}
                <div className="flex flex-col gap-2.5 mb-4 border-b border-slate-100/60 dark:border-slate-800/60 pb-4">
                  {/* Search query */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                      type="text"
                      placeholder="Search Customer name, application registration, demographic location..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-blue-500 text-slate-700 dark:text-slate-150"
                    />
                  </div>

                  {/* Criteria selects */}
                  <div className="grid grid-cols-3 gap-2">
                    {/* Status */}
                    <div className="space-y-0.5">
                      <span className="text-[9px] uppercase font-bold text-slate-400">Case Work status</span>
                      <select 
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 rounded-lg focus:outline-none"
                      >
                        <option value="All">All Statuses</option>
                        <option value="New Lead">New Lead</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Documents Pending">Docs Pending</option>
                        <option value="Under Verification">Under Verification</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Disbursed">Disbursed</option>
                      </select>
                    </div>

                    {/* Sourced Loan Type */}
                    <div className="space-y-0.5">
                      <span className="text-[9px] uppercase font-bold text-slate-400">Class Selection</span>
                      <select 
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 rounded-lg focus:outline-none"
                      >
                        <option value="All">All Loan Types</option>
                        <option value="Home Loan">Home Loan</option>
                        <option value="Loan Against Property">Loan Against Property</option>
                        <option value="Business Loan">Business Loan</option>
                        <option value="Personal Loan">Personal Loan</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    {/* Allocating Agent */}
                    <div className="space-y-0.5">
                      <span className="text-[9px] uppercase font-bold text-slate-400">Allocated Partner</span>
                      <select 
                        value={agentFilter}
                        onChange={(e) => setAgentFilter(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 rounded-lg focus:outline-none"
                      >
                        <option value="All">All Sourcing Partners</option>
                        {agents.map(a => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Sourced lists table */}
                {filteredLeads.length === 0 ? (
                  <div className="p-10 border border-dashed border-slate-100 dark:border-slate-800 rounded-xl text-center space-y-1">
                    <p className="text-slate-400 text-xs">No active loan cases found with this query.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredLeads.map((lead) => {
                      const isSelected = selectedLead?.id === lead.id;

                      return (
                        <div 
                          key={lead.id}
                          onClick={() => setSelectedLead(isSelected ? null : lead)}
                          className={`py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 cursor-pointer transition-colors px-1.5 rounded-xl ${
                            isSelected ? 'bg-blue-50/20 dark:bg-blue-950/10' : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/10'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{lead.applicantName}</h4>
                              <span className={`text-[9px] font-bold px-1.5 py-0.2 border rounded-full ${getStatusColor(lead.status)}`}>
                                {lead.status}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-slate-400 font-mono">
                              <span>Ref: {lead.applicationNumber}</span>
                              <span>•</span>
                              <span>{lead.loanType}</span>
                              <span>•</span>
                              <span className="text-blue-600 dark:text-blue-400">Sourcing: {lead.agentName}</span>
                            </div>
                          </div>

                          <div className="text-right shrink-0 flex items-center gap-3">
                            <div className="hidden sm:block">
                              <p className="text-xs font-black text-slate-800 dark:text-slate-100 font-mono">₹{lead.amount.toLocaleString('en-IN')}</p>
                              <p className="text-[10px] text-slate-400 font-mono">{lead.date}</p>
                            </div>
                            <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Lead selected allocation details, document checkers and actions */}
            <div className="space-y-4">
              <AnimatePresence mode="wait">
                {selectedLead ? (
                  <motion.div 
                    key={selectedLead.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4"
                  >
                    {/* Header */}
                    <div className="flex justify-between items-start gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div>
                        <span className="text-[9px] uppercase font-bold text-blue-500 font-mono">File Inspection Desk</span>
                        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">{selectedLead.applicantName}</h4>
                        <p className="text-[10px] text-slate-450 font-mono">{selectedLead.applicationNumber} ({selectedLead.location})</p>
                      </div>
                      <button 
                        onClick={() => setSelectedLead(null)}
                        className="p-1 rounded-full bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-slate-450"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Operational Actions Grid */}
                    <div className="grid grid-cols-4 gap-1.5">
                      <button 
                        onClick={() => setActiveLeadForAssign(selectedLead)}
                        className="px-2 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-100 dark:bg-slate-950 dark:border-slate-800 rounded-xl text-center tracking-tight text-[10px] font-bold text-slate-700 dark:text-slate-300"
                      >
                        <UserCheck className="w-3.5 h-3.5 mx-auto mb-1 text-slate-500" /> Re-allocate
                      </button>
                      <button 
                        onClick={() => setActiveLeadForStatus(selectedLead)}
                        className="px-2 py-2 bg-slate-55 hover:bg-slate-100 border border-slate-100 dark:bg-slate-950 dark:border-slate-800 rounded-xl text-center tracking-tight text-[10px] font-bold text-slate-700 dark:text-slate-300"
                      >
                        <Clipboard className="w-3.5 h-3.5 mx-auto mb-1 text-slate-500" /> Loan Status
                      </button>
                      <button 
                        onClick={() => setActiveLeadForWhatsApp(selectedLead)}
                        className="px-2 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 dark:bg-emerald-950/20 dark:border-emerald-900/10 rounded-xl text-center tracking-tight text-[10px] font-bold text-emerald-700 dark:text-emerald-400"
                      >
                        <MessageSquare className="w-3.5 h-3.5 mx-auto mb-1 text-emerald-500" /> WhatsApp
                      </button>
                      <button 
                        onClick={() => {
                          if (navigator.share) {
                            navigator.share({
                              title: 'Lead Details',
                              text: `Lead for ${selectedLead.applicantName} - ${selectedLead.loanType} - Status: ${selectedLead.status} - Amount: ₹${selectedLead.amount.toLocaleString('en-IN')}`,
                              url: window.location.href,
                            }).catch(console.error);
                          }
                        }}
                        className="px-2 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/10 rounded-xl text-center tracking-tight text-[10px] font-bold text-blue-700 dark:text-blue-400"
                      >
                        <Share2 className="w-3.5 h-3.5 mx-auto mb-1 text-blue-500" /> Share
                      </button>
                    </div>

                    {/* General Summary */}
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between p-2 hover:bg-slate-50 bg-slate-50/50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl transition-all">
                        <span className="text-slate-400">Loan Value:</span>
                        <span className="font-extrabold text-slate-850 dark:text-slate-100 font-mono">₹{selectedLead.amount.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between p-2 hover:bg-slate-50 bg-slate-50/50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl transition-all">
                        <span className="text-slate-400">Allocated Sourcing Partner:</span>
                        <span className="font-semibold text-blue-650 dark:text-blue-400">{selectedLead.agentName}</span>
                      </div>
                      <div className="flex justify-between p-2 hover:bg-slate-50 bg-slate-50/50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl transition-all">
                        <span className="text-slate-400">Mobile No:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{selectedLead.mobile}</span>
                      </div>
                      <div className="flex justify-between p-2 hover:bg-slate-50 bg-slate-50/50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl transition-all">
                        <span className="text-slate-400">Email ID:</span>
                        <span className="font-medium text-slate-700 dark:text-slate-200">{selectedLead.email}</span>
                      </div>
                    </div>

                    {/* Sourced documents check lists */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block mb-1">compliance files checklist</span>
                      
                      <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                        {selectedLead.documents.map(doc => {
                          const isUploaded = doc.status === 'Uploaded';
                          return (
                            <div 
                              key={doc.id}
                              onClick={() => {
                                setCurrentSelectedLeadForDoc(selectedLead);
                                setDocViewerDoc(doc);
                              }}
                              className={`p-2 border rounded-xl flex items-center justify-between text-[11px] cursor-pointer hover:border-slate-350 transition-colors ${
                                isUploaded 
                                  ? 'bg-emerald-50/15 border-emerald-100 dark:bg-emerald-950/10 dark:border-emerald-900/20 text-emerald-800 dark:text-emerald-400' 
                                  : 'bg-slate-50 border-slate-100 dark:bg-slate-950 dark:border-slate-850 text-slate-500'
                              }`}
                            >
                              <span className="truncate pr-2">• {doc.name}</span>
                              <div className="flex items-center gap-2">
                                <label className="cursor-pointer text-[9px] font-bold uppercase shrink-0 hover:text-blue-600 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                                  {isUploaded ? 'Update' : 'Upload'}
                                  <input 
                                    type="file" 
                                    className="hidden" 
                                    onChange={(e) => handleManagerDocumentUpload(e, selectedLead, doc.id)}
                                  />
                                </label>
                                {isUploaded && (
                                  <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (doc.fileData) {
                                          const link = document.createElement('a');
                                          link.href = doc.fileData;
                                          link.download = doc.fileName || 'document.pdf';
                                          document.body.appendChild(link);
                                          link.click();
                                          document.body.removeChild(link);
                                        }
                                      }}
                                      className="p-1 hover:bg-emerald-200 rounded text-emerald-800"
                                  >
                                      <Download className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Lead History metrics */}
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">complete audit trail history</span>
                      <div className="space-y-1 max-h-[100px] overflow-y-auto font-mono text-[9px] text-slate-400">
                        {selectedLead.history.slice().reverse().map(h => (
                          <div key={h.id} className="flex gap-1.5 py-0.5 truncate leading-none">
                            <span>{h.date.substring(5, 16)}</span>
                            <span className="text-slate-600 font-bold dark:text-slate-350">{h.action}:</span>
                            <span className="italic truncate font-sans text-slate-500">{h.notes}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-205 dark:border-slate-800 rounded-3xl p-8 text-center space-y-2">
                    <span className="h-10 w-10 bg-blue-50 dark:bg-blue-950/40 rounded-full flex items-center justify-center mx-auto text-blue-600">
                      <Search className="w-5 h-5 text-blue-500" />
                    </span>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">Audit Sourced Lead Detail</h4>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">Click on any application profile listed in general registry list to manage allocation, update loan state, or text updates.</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* TAB 3: Sourcing Agents Directory */}
        {activeTab === 'agents' && (
          <motion.div 
            key="agents"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 shadow-xs">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-801 dark:text-slate-100">Authorised Sourcing Agents and Employees</h3>
                <p className="text-[11px] text-slate-400">Manager can build login IDs, edit commission slabs, or disable active accounts.</p>
              </div>
              <button 
                onClick={() => setShowAddAgentModal(true)}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" /> Add Sourcing Partner
              </button>
            </div>

            {/* Grid of Agents */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {agents.map((agent) => {
                const totalAgentLeadsCount = leads.filter(l => l.agentId === agent.id).length;
                const agentDisbursedCases = leads.filter(l => l.agentId === agent.id && l.status === 'Disbursed');
                const agentDisbursedVolume = agentDisbursedCases.reduce((sum, l) => sum + l.amount, 0);

                return (
                  <div 
                    key={agent.id}
                    className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      {/* Top Header Card */}
                      <div className="flex justify-between items-start border-b border-slate-50 dark:border-slate-800 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="h-9 w-9 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center text-sm font-black uppercase">
                            {agent.name.split(' ').map(l => l[0]).join('')}
                          </span>
                          <div>
                            <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">{agent.name}</h4>
                            <span className="text-[9px] font-mono text-blue-600 dark:text-blue-400 uppercase font-bold bg-blue-50/50 dark:bg-blue-950/25 px-1.5 py-0.2 rounded-full">
                              Sourcing Agent ({agent.commissionRate}% Slab)
                            </span>
                          </div>
                        </div>

                        {agent.id !== 'mgr_1' && (
                          <button 
                            onClick={() => {
                              if (confirm(`Remove sourcing agent portfolio: ${agent.name}? This resets allocation metrics.`)) {
                                onRemoveAgent(agent.id);
                              }
                            }}
                            className="p-1.5 rounded-full hover:bg-rose-50 text-rose-500 hover:text-rose-600 transition-colors"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Contact metadata */}
                      <div className="space-y-1 text-xs text-slate-650 dark:text-slate-350">
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-mono">{agent.mobile}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span className="truncate">{agent.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-mono text-[10px]">
                            {showAgentPassword[agent.id] ? agent.password : '••••••••'}
                          </span>
                          <button onClick={() => togglePasswordVisibility(agent.id)} className="ml-1 text-slate-400 hover:text-blue-500">
                             {showAgentPassword[agent.id] ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          </button>
                        </div>
                      </div>

                      {/* Performance metrics card */}
                      <div className="bg-slate-50 dark:bg-slate-950/40 p-3.5 rounded-2xl border border-slate-100/60 dark:border-slate-800/60 grid grid-cols-2 gap-2 text-center">
                        <div>
                          <span className="text-[9px] uppercase font-bold text-slate-400">Sourced Cases</span>
                          <p className="text-sm font-black text-slate-805 dark:text-slate-100 font-mono mt-0.5">{totalAgentLeadsCount}</p>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase font-bold text-slate-400">Disbursed Amt</span>
                          <p className="text-sm font-black text-emerald-600 dark:text-emerald-550 font-mono mt-0.5">₹{(agentDisbursedVolume / 100000).toFixed(1)} L</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-50 dark:border-slate-800 flex justify-between items-center">
                      <span className="text-[10px] text-slate-400">Created: {agent.createdAt}</span>
                      <button 
                        onClick={() => {
                          const rate = prompt(`Update customized commission rate % for agent ${agent.name}:`, agent.commissionRate.toString());
                          if (rate && !isNaN(parseFloat(rate))) {
                            onUpdateAgent({
                              ...agent,
                              commissionRate: parseFloat(rate)
                            });
                            alert('Sourcing Commission parameters saved!');
                          }
                        }}
                        className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                      >
                        <Edit className="w-3 h-3" /> Adjust Commission
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* TAB 4: Financial Payment Ledgers */}
        {activeTab === 'payouts' && (
          <motion.div 
            key="payouts"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="space-y-6"
          >
            {/* KPI Cards section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <span className="text-[10px] font-bold text-slate-450 dark:text-slate-500 uppercase tracking-wider block">Total Sourcing commission yield</span>
                <div className="text-2xl font-black text-slate-800 dark:text-slate-100 font-mono mt-1">₹{(totalCommissionsPaid + totalCommissionsPending).toLocaleString('en-IN')}</div>
                <p className="text-[10px] text-slate-400 mt-1">Total payout tracked</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-xs relative overflow-hidden">
                <div className="absolute right-3 top-3 h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase tracking-wider block">Closed Settlements Paid</span>
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-500 font-mono mt-1">₹{totalCommissionsPaid.toLocaleString('en-IN')}</div>
                <p className="text-[10px] text-slate-400 mt-1">Cleared from RoyTech banking reserves</p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-500 uppercase tracking-wider block">Awaiting Payout Balance</span>
                <div className="text-2xl font-black text-amber-610 dark:text-amber-500 font-mono mt-1">₹{totalCommissionsPending.toLocaleString('en-IN')}</div>
                <p className="text-[10px] text-slate-400 mt-1">Pending payout settlements</p>
              </div>
            </div>

            {/* List of disbused cases / commissions */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-805 dark:text-slate-100 mb-4">Payout Accounts Allocation Summary</h3>
              
              {disbursedCases.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-100 rounded-xl">No disbursed loan files calculated yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
                    <thead>
                      <tr className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                        <th className="py-2.5">Application</th>
                        <th className="py-2.5">Customer Sourced</th>
                        <th className="py-2.5">Disbused Amount</th>
                        <th className="py-2.5">Agent Details</th>
                        <th className="py-2.5 text-right">Commission Earned</th>
                        <th className="py-2.5 text-right">Action status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800/40">
                      {disbursedCases.map((lead) => (
                        <tr key={lead.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all font-mono">
                          <td className="py-3 font-semibold text-slate-800 dark:text-slate-200">{lead.applicationNumber}</td>
                          <td className="py-3 font-sans text-xs text-slate-700 dark:text-slate-300 font-medium">{lead.applicantName}</td>
                          <td className="py-3 font-bold text-slate-800 dark:text-slate-100">₹{(lead.disbursementAmount || lead.amount).toLocaleString('en-IN')}</td>
                          <td className="py-3 text-blue-600 dark:text-blue-400 font-sans font-semibold">{lead.agentName}</td>
                          <td className="py-3 text-right font-black text-blue-700 dark:text-blue-300">₹{(lead.commissionEarned || 0).toLocaleString('en-IN')}</td>
                          <td className="py-3 text-right">
                            <button 
                              onClick={() => handleCommissionToggle(lead)}
                              className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-colors ${
                                lead.commissionPaid 
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400' 
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400'
                              }`}
                            >
                              {lead.commissionPaid ? 'Settled (Paid)' : 'Mark as Cleared'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 5: Audit Logs & snapshots recovery */}
        {activeTab === 'audits' && (
          <motion.div 
            key="audits"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="space-y-6"
          >
            {/* Command backup control cards */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">System backups with secure Encryption</h4>
                <p className="text-[11px] text-slate-400">Download system database snapshot tokens or restore histories to bypass local storage cleansers.</p>
              </div>
              <button 
                onClick={() => setShowBackupModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 transition-colors"
              >
                <Database className="w-3.5 h-3.5" /> Launch Backup engine
              </button>
            </div>

            {/* Audit list representation */}
            <div className="bg-slate-950 border border-slate-900 text-slate-350 font-mono text-[11px] p-5 rounded-3xl shadow-lg space-y-4 max-h-[500px] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-slate-900 pb-2 bg-slate-900/40 p-2 rounded">
                <span className="text-emerald-400 font-bold">// SECURE AUDIT LOOPS STREAM LOGS</span>
                <span className="text-[9px] text-slate-500">ROYTECH SECURE CONTAINER DECK</span>
              </div>

              <div className="space-y-3.5">
                {auditLogs.slice().reverse().map((log) => (
                  <div key={log.id} className="space-y-1 hover:bg-slate-900/50 p-2 rounded transition-all">
                    <div className="flex justify-between text-slate-500 text-[10px] bg-slate-900/20 p-1 rounded">
                      <span className="text-blue-400 font-bold">SHA-256 ID: {log.id}</span>
                      <span>{log.timestamp} • IP: {log.ipAddress || '127.0.0.1'}</span>
                    </div>
                    <p className="text-slate-300">
                      <span className="text-emerald-500 font-black">[{log.userName}]</span> 
                      <span className="text-blue-400 font-semibold"> ({log.role}) </span> 
                      executed action: <span className="text-slate-100 font-bold">{log.action}</span>
                    </p>
                    <p className="text-slate-400 italic text-[10px] pl-4">Details: "{log.details}"</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 6: Integrated MySQL Database Console */}
        {activeTab === 'mysql_server' && (
          <motion.div 
            key="mysql_server"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="space-y-6"
          >
            <MySQLConsole mysqlLogs={mysqlLogs} onRefreshDB={onRefreshDB} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. Manager direct sourcing form modal */}
      {showAddLeadModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-3xl border border-slate-150 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex justify-between items-center">
              <div>
                <h4 className="text-sm font-bold text-slate-850 dark:text-slate-100">Direct Case Allocation Wizard</h4>
                <p className="text-[10px] text-slate-400">Managers can directly log a profile and assign responsibility</p>
              </div>
              <button onClick={() => setShowAddLeadModal(false)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManagerDirectSourcing} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Select Sourcing Agent Allocation *</label>
                  <select 
                    required
                    value={formAgentId}
                    onChange={(e) => setFormAgentId(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-blue-500"
                  >
                    <option value="">-- Choose Agent Sourcing --</option>
                    {agents.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.commissionRate}%)</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Loan Sourcing Classification</label>
                  <select 
                    value={formLoanType}
                    onChange={(e) => setFormLoanType(e.target.value as LoanType)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-xl"
                  >
                    <option value="Home Loan">Home Loan</option>
                    <option value="Loan Against Property">Loan Against Property</option>
                    <option value="Business Loan">Business Loan</option>
                    <option value="Personal Loan">Personal Loan</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Client Applicant Name *</label>
                  <input 
                    type="text" required placeholder="PAN Card Name" value={formApplicantName}
                    onChange={(e) => setFormApplicantName(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Co-Applicant Sourcing</label>
                  <input 
                    type="text" placeholder="Joint signatory" value={formCoApplicantName}
                    onChange={(e) => setFormCoApplicantName(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Requested Loan Value (INR) *</label>
                  <input 
                    type="number" required placeholder="Value amount" value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Client Sourced Phone *</label>
                  <input 
                    type="tel" required placeholder="Applicant mobile" value={formMobile}
                    onChange={(e) => setFormMobile(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-855 rounded-xl font-mono"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Sourcing Location *</label>
                  <input 
                    type="text" required placeholder="Sourcing geography location" value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-855 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Internal note and comments</label>
                <textarea 
                  placeholder="Insert custom notes about security or CIBIL validation details here..." value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl h-18 outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button type="submit" className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg">Submit Directly & Allocate</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Add Agent credentials form modal */}
      {showAddAgentModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl border border-slate-150 dark:border-slate-850 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex justify-between items-center">
              <h4 className="text-xs font-bold text-slate-850 dark:text-slate-105">Compile Sourcing Login Credentials</h4>
              <button onClick={() => setShowAddAgentModal(false)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAgentSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-450 block mb-1">Agent / Sourcing Partner Name *</label>
                <input 
                  type="text" required placeholder="Full partner name" value={newAgentName}
                  onChange={(e) => setNewAgentName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-450 block mb-1">Assigned Sourcing Email (Login ID) *</label>
                <input 
                  type="email" required placeholder="name@roytech.com" value={newAgentEmail}
                  onChange={(e) => setNewAgentEmail(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-450 block mb-1">Agent Mobile *</label>
                <input 
                  type="tel" required placeholder="10 digit contact" value={newAgentMobile}
                  onChange={(e) => setNewAgentMobile(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-450 block mb-1">Allocated Sourcing Commission (% Slab) *</label>
                <select 
                  value={newAgentCommRate}
                  onChange={(e) => setNewAgentCommRate(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
                >
                  <option value="0.3">0.30% Commission Slab</option>
                  <option value="0.4">0.40% Commission Slab</option>
                  <option value="0.5">0.50% Commission Slab</option>
                  <option value="0.6">0.60% Commission Slab</option>
                  <option value="0.8">0.80% Commission Slab</option>
                  <option value="1.0">1.00% Commission Slab</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-450 block mb-1">Agent Access Password *</label>
                <input 
                  type="password" required placeholder="Predefined key or space security" value={newAgentPassword}
                  onChange={(e) => setNewAgentPassword(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono"
                />
              </div>

              <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all">
                Add Sourcing Agent Portfolio
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 6. Send CRM Task modal */}
      {showQueryModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl border border-slate-150 dark:border-slate-850 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex justify-between items-center">
              <h4 className="text-xs font-bold text-slate-855 dark:text-slate-101">Transmit Communication Query Task</h4>
              <button onClick={() => setShowQueryModal(false)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTransmitQuery} className="p-5 space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Target Sourcing Agent Recipient</label>
                <select 
                  value={queryTargetAgent}
                  onChange={(e) => setQueryTargetAgent(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                >
                  <option value="all">all Sourcing Agents (Broadcast)</option>
                  {agents.map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Referenced Customer Case (Optional)</label>
                <select 
                  value={queryRefLead}
                  onChange={(e) => setQueryRefLead(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none"
                >
                  <option value="">No Sourced Case Referenced</option>
                  {leads.map(l => (
                    <option key={l.id} value={l.id}>{l.applicantName} ({l.applicationNumber})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Query Subject / Action required *</label>
                <input 
                  type="text" required placeholder="e.g. Upload March Bank statements" value={queryTitle}
                  onChange={(e) => setQueryTitle(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Detailed description *</label>
                <textarea 
                  required placeholder="Details..." value={queryContent}
                  onChange={(e) => setQueryContent(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl h-20 outline-none focus:border-blue-500"
                />
              </div>

              <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all">
                Transmit Task Alert
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 7. Re-allocation agent assign modal */}
      {activeLeadForAssign && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl border border-slate-150 dark:border-slate-850 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex justify-between items-center bg-slate-50">
              <h4 className="text-xs font-bold text-slate-855">Portfolio Re-allocate desk</h4>
              <button onClick={() => setActiveLeadForAssign(null)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 font-medium">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Allocate case: {activeLeadForAssign.applicantName}</span>
              <p className="text-[11px] text-slate-400 leading-relaxed">Choose an active sourcing agent to take responsibility for document validation and client communication.</p>

              <div className="space-y-2 max-h-[220px] overflow-y-auto">
                {agents.map((agt) => (
                  <button 
                    key={agt.id}
                    onClick={() => handleLeadReallocation(activeLeadForAssign, agt.id)}
                    className="w-full p-2.5 bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 dark:bg-slate-950 dark:border-slate-800 dark:hover:bg-slate-900 rounded-xl text-left text-xs font-bold text-slate-705 dark:text-slate-350 flex justify-between items-center transition-colors"
                  >
                    <span>{agt.name}</span>
                    <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400">Commission Rate: {agt.commissionRate}%</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. Loan Status Workflow change modal */}
      {activeLeadForStatus && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl border border-slate-150 dark:border-slate-850 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex justify-between items-center bg-slate-50">
              <h4 className="text-xs font-bold text-slate-850">Workflow Progress desk</h4>
              <button onClick={() => setActiveLeadForStatus(null)} className="p-1 rounded-full text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleWorkflowStatusUpdate} className="p-5 space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Sourced Case: {activeLeadForStatus.applicantName}</span>
                <p className="text-[11px] text-slate-450 leading-relaxed">Select workflow status step in appraisal channel. Selecting disbursed calculates agent sourcing commissions automatically.</p>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-450 block mb-1">Target Appraisal status</label>
                <select 
                  value={statusInput}
                  onChange={(e) => setStatusInput(e.target.value as LeadStatus)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-xl focus:outline-none"
                >
                  <option value="New Lead">New Lead</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Documents Pending">Documents Pending</option>
                  <option value="Under Verification">Under Verification</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Disbursed">Disbursed (Ledger Close)</option>
                </select>
              </div>

              {/* Conditional Rejection Field */}
              {statusInput === 'Rejected' && (
                <div className="space-y-1 animate-fadeIn">
                  <label className="text-[10px] uppercase font-bold text-red-500 block mb-1">rejection reason comments *</label>
                  <input 
                    type="text" required placeholder="Specify why the bank declined (underwriting core, low CIBIL, ratio limits)" value={rejectionNote}
                    onChange={(e) => setRejectionNote(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
                  />
                </div>
              )}

              {/* Conditional Disbursed Field */}
              {statusInput === 'Disbursed' && (
                <div className="space-y-4 animate-fadeIn">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-emerald-600 block mb-1">Actual Disbursed value from Bank (INR) *</label>
                    <input 
                      type="number" required placeholder={`Recommended: ₹${activeLeadForStatus.amount}`} value={disbursalValue}
                      onChange={(e) => setDisbursalValue(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono"
                    />
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-100 border-dashed text-[11px] text-slate-500 space-y-1 text-left">
                    <div className="flex justify-between">
                      <p>Sourcing Agent Commission Rate:</p>
                      <p className="font-bold text-blue-600">{(agents.find(a => a.id === activeLeadForStatus.agentId)?.commissionRate || 0.5)}%</p>
                    </div>
                    <div className="flex justify-between">
                      <p>Estimated payouts royalty:</p>
                      <p className="font-bold text-emerald-600">₹{((parseFloat(disbursalValue) || activeLeadForStatus.amount) * ((agents.find(a => a.id === activeLeadForStatus.agentId)?.commissionRate || 0.5) / 100)).toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                </div>
              )}

              <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all">
                Update Appraisal Status
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 9. WhatsApp notification selector modal */}
      {activeLeadForWhatsApp && (
        <WhatsAppIntegrationModal 
          lead={activeLeadForWhatsApp}
          brandPhone="9518781414"
          onClose={() => setActiveLeadForWhatsApp(null)}
        />
      )}

      {/* 10. Database Backup/Recovery modal */}
      {showBackupModal && (
        <BackupDatabaseModal 
          leads={leads}
          users={agents}
          onImportBackup={(snapshot) => {
            onImportBackup(snapshot);
            setShowBackupModal(false);
          }}
          onClose={() => setShowBackupModal(false)}
        />
      )}

      {/* 11. Document viewer modal overlay */}
      {docViewerDoc && currentSelectedLeadForDoc && (
        <DocumentViewerModal 
          document={docViewerDoc}
          onClose={() => {
            setDocViewerDoc(null);
            setCurrentSelectedLeadForDoc(null);
          }}
          readOnly={true} // Manager reads only
        />
      )}
    </div>
  );
};
