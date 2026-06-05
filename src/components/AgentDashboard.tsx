import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, Search, Filter, Calendar, FileText, Upload, 
  MapPin, ShieldCheck, Mail, Phone, MessageSquare, AlertCircle, 
  Send, ChevronRight, User as UserIcon, ArrowUpRight, CheckCircle, Info, Paperclip, X
} from 'lucide-react';
import { Lead, LoanType, LeadStatus, User, InternalMessage, Notification, LeadDocument } from '../types';
import { getDefaultDocuments } from '../mockData';
import { DocumentViewerModal } from './SharedComponents';

interface AgentDashboardProps {
  agent: User;
  leads: Lead[];
  onAddLead: (lead: Lead) => void;
  onUpdateLead: (lead: Lead) => void;
  messages: InternalMessage[];
  onSendMessage: (receiverId: string, title: string, content: string, leadId?: string, leadName?: string) => void;
  onAddReplyToMessage: (messageId: string, content: string) => void;
}

export const AgentDashboard: React.FC<AgentDashboardProps> = ({
  agent,
  leads,
  onAddLead,
  onUpdateLead,
  messages,
  onSendMessage,
  onAddReplyToMessage
}) => {
  // Filters & Sourcing Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // New Lead Sourcing modal
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [docViewerDoc, setDocViewerDoc] = useState<LeadDocument | null>(null);
  const [currentSelectedLeadForDoc, setCurrentSelectedLeadForDoc] = useState<Lead | null>(null);

  // Messages communications states
  const [activeMessage, setActiveMessage] = useState<InternalMessage | null>(null);
  const [replyText, setReplyText] = useState('');

  // Sourcing form state
  const [formStep, setFormStep] = useState(1);
  const [formLoanType, setFormLoanType] = useState<LoanType>('Personal Loan');
  const [formEmploymentType, setFormEmploymentType] = useState<'Salaried' | 'Business'>('Salaried');
  const [formApplicantName, setFormApplicantName] = useState('');
  const [formCoApplicantName, setFormCoApplicantName] = useState('');
  const [formMobile, setFormMobile] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formPanNumber, setFormPanNumber] = useState('');
  const [formAadhaarNumber, setFormAadhaarNumber] = useState('');
  const [formItrFiled, setFormItrFiled] = useState(false);
  const [customDocuments, setCustomDocuments] = useState<LeadDocument[]>([]);
  const [newDocName, setNewDocName] = useState('');

  // Filter leads owned by this agent
  const agentLeads = leads.filter(l => l.agentId === agent.id);

  // Filtered Leads in grid
  const filteredLeads = agentLeads.filter(lead => {
    const matchesSearch = 
      lead.applicantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.applicationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.mobile.includes(searchTerm) ||
      lead.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'All' || lead.status === statusFilter;
    const matchesType = typeFilter === 'All' || lead.loanType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  // Calculate quick metrics for Agent Sourcing KPI widgets
  const targetMetrics = {
    total: agentLeads.length,
    pending: agentLeads.filter(l => l.status === 'Documents Pending' || l.status === 'New Lead').length,
    approved: agentLeads.filter(l => l.status === 'Approved').length,
    disbursed: agentLeads.filter(l => l.status === 'Disbursed').length,
    volumeDisbursed: agentLeads.filter(l => l.status === 'Disbursed').reduce((sum, l) => sum + l.amount, 0),
    earnings: agentLeads.filter(l => l.status === 'Disbursed').reduce((sum, l) => sum + (l.commissionEarned || 0), 0)
  };

  // Sourcing Form Submit controller
  const handleAddNewLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formApplicantName || !formMobile || !formAmount || !formLocation) {
      alert('Kindly fill in all mandatory applicant records.');
      return;
    }

    const applicationNo = `ROY-DL-2026-0${leads.length + 1}`;
    const initialDocs = [...getDefaultDocuments(formLoanType, formEmploymentType), ...customDocuments];

    const newLeadRecord: Lead = {
      id: `lead_${Date.now()}`,
      applicationNumber: applicationNo,
      applicantName: formApplicantName,
      coApplicantName: formCoApplicantName || undefined,
      mobile: formMobile,
      email: formEmail || `${formApplicantName.toLowerCase().replace(/\s+/g, '')}@example.com`,
      panNumber: formPanNumber,
      aadhaarNumber: formAadhaarNumber,
      itrFiled: formItrFiled,
      loanType: formLoanType,
      amount: parseFloat(formAmount),
      status: 'New Lead',
      agentId: agent.id,
      agentName: agent.name,
      date: new Date().toISOString().split('T')[0],
      location: formLocation,
      documents: initialDocs,
      notes: formNotes || `Application sourced under ${formLoanType} checklist.`,
      history: [
        {
          id: `h_${Date.now()}`,
          date: new Date().toISOString().replace('T', ' ').substring(0, 19),
          action: 'Lead Created',
          user: agent.name,
          role: 'Agent',
          notes: 'Agent registered loan application via on-site sourcing wizard.'
        }
      ]
    };

    onAddLead(newLeadRecord);
    
    // Reset Form parameters
    setFormStep(1);
    setFormApplicantName('');
    setFormCoApplicantName('');
    setFormMobile('');
    setFormEmail('');
    setFormAmount('');
    setFormLocation('');
    setFormNotes('');
    setFormPanNumber('');
    setFormAadhaarNumber('');
    setFormItrFiled(false);
    setCustomDocuments([]);
    setNewDocName('');
    setShowSubmitModal(false);
  };

  const handleDocumentSimulation = (uploadedFileName?: string, uploadedFileData?: string) => {
    if (!docViewerDoc || !currentSelectedLeadForDoc) return;

    const fileNamesMap: Record<string, string> = {
      aadhaar_front: 'aadhaar_front_scancopy.pdf',
      aadhaar_back: 'aadhaar_back_scancopy.pdf',
      pan: 'pan_card_national.pdf',
      bank_statement: 'yearly_stmt_compressed.pdf',
      utility_bill: 'electricity_gas_receipt.pdf',
      property_docs: 'property_registry_approved.pdf',
      shop_act: 'shop_municipal_license.pdf',
      udyam: 'msme_udyam_reg_cert.pdf',
      rent_agreement: 'rent_agreement_stamped.pdf',
      salary_slips: 'salary_receipts_6months.pdf',
    };

    const targetFileName = uploadedFileName || fileNamesMap[docViewerDoc.id] || 'scanned_attachment.pdf';
    const targetFileData = uploadedFileData || '';

    const updatedDocsList = currentSelectedLeadForDoc.documents.map(d => {
      if (d.id === docViewerDoc.id) {
        return {
          ...d,
          status: 'Uploaded' as const,
          fileName: targetFileName,
          fileData: targetFileData,
          uploadedAt: new Date().toISOString().split('T')[0]
        };
      }
      return d;
    });

    const isAllMandatoryDone = updatedDocsList
      .filter(d => d.required)
      .every(d => d.status === 'Uploaded');

    const nextStatus: LeadStatus = isAllMandatoryDone ? 'Under Verification' : 'Documents Pending';

    const statusChangeNote = isAllMandatoryDone 
      ? 'All mandatory files gathered. Automated status progression to Under Verification initiated.'
      : `Uploaded mandatory document: ${docViewerDoc.name}. Key attachments still pending.`;

    const nextLeadVal: Lead = {
      ...currentSelectedLeadForDoc,
      status: nextStatus,
      documents: updatedDocsList,
      history: [
        ...currentSelectedLeadForDoc.history,
        {
          id: `h_upload_${Date.now()}`,
          date: new Date().toISOString().replace('T', ' ').substring(0, 19),
          action: 'Documents Uploaded',
          user: agent.name,
          role: 'Agent',
          notes: statusChangeNote
        }
      ]
    };

    onUpdateLead(nextLeadVal);
    
    // React state updates
    const refreshedDoc = updatedDocsList.find(d => d.id === docViewerDoc.id) || null;
    setDocViewerDoc(refreshedDoc);
    setCurrentSelectedLeadForDoc(nextLeadVal);
    if (selectedLead && selectedLead.id === nextLeadVal.id) {
      setSelectedLead(nextLeadVal);
    }
  };

  // Message Replies
  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !activeMessage) return;

    onAddReplyToMessage(activeMessage.id, replyText);
    setReplyText('');
    
    // refresh active message view
    const updatedMsg = messages.find(m => m.id === activeMessage.id);
    if (updatedMsg) {
      setActiveMessage(updatedMsg);
    }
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
      default: return 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-350';
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-1">
      {/* 1. Hero Welcomer and CTA */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 md:p-6 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-3xl text-white shadow-lg relative overflow-hidden">
        {/* Background ambient radial circles */}
        <div className="absolute inset-x-0 top-0 h-40 bg-radial-gradient from-transparent via-blue-500/10 to-transparent pointer-events-none"></div>

        <div className="space-y-1 relative z-10">
          <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Sourcing Agent Portfolio
          </span>
          <h1 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2">
            Welcome Back, {agent.name}!
          </h1>
          <p className="text-xs text-slate-400 max-w-md">
            Manage leads, upload compliance PDFs, and review payouts. Your direct agent commission rate: <span className="text-emerald-400 font-bold font-mono">{agent.commissionRate}%</span>
          </p>
        </div>

        <button 
          onClick={() => setShowSubmitModal(true)}
          className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-5 py-3 rounded-xl shadow-lg border border-blue-500 transition-all flex items-center gap-2 relative z-10 self-start md:self-center"
        >
          <Plus className="w-4 h-4" /> Source New Lead
        </button>
      </div>

      {/* 2. Sourcing KPI Dashboard Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {/* Total Active Leads Sourced */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[10px] font-bold text-slate-450 dark:text-slate-500 uppercase tracking-wider">Sourced Cases</div>
          <div className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-150 font-mono mt-1">{targetMetrics.total}</div>
          <p className="text-[9px] text-slate-400 mt-0.5">Full lifetime file entries</p>
          <div className="absolute right-3.5 bottom-3.5 text-blue-500 bg-blue-50/50 dark:bg-blue-950/30 p-1.5 rounded-lg">
            <Paperclip className="w-4 h-4" />
          </div>
        </div>

        {/* Pending compliance Docs */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[10px] font-bold text-amber-650 dark:text-amber-500 uppercase tracking-wider">Pending Files</div>
          <div className="text-xl md:text-2xl font-black text-amber-650 dark:text-amber-500 font-mono mt-1">{targetMetrics.pending}</div>
          <p className="text-[9px] text-slate-400 mt-0.5">Awaiting mandatory KYC uploads</p>
          <div className="absolute right-3.5 bottom-3.5 text-amber-500 bg-amber-50/50 dark:bg-amber-950/30 p-1.5 rounded-lg">
            <AlertCircle className="w-4 h-4" />
          </div>
        </div>

        {/* Paid Closed commission */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 uppercase tracking-wider">Disbursed Volume</div>
          <div className="text-xl md:text-2xl font-black text-emerald-600 dark:text-emerald-550 font-mono mt-1">₹{(targetMetrics.volumeDisbursed / 100000).toFixed(1)} L</div>
          <p className="text-[9px] text-slate-400 mt-0.5">Closed deals bank transfer</p>
          <div className="absolute right-3.5 bottom-3.5 text-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 p-1.5 rounded-lg">
            <CheckCircle className="w-4 h-4" />
          </div>
        </div>

        {/* Commision earned */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Your Earnings</div>
          <div className="text-xl md:text-2xl font-black text-blue-600 dark:text-blue-400 font-mono mt-1">₹{targetMetrics.earnings.toLocaleString('en-IN')}</div>
          <p className="text-[9px] text-slate-400 mt-0.5">Calculated sourcing royalty</p>
          <div className="absolute right-3.5 bottom-3.5 text-blue-500 bg-blue-50/50 dark:bg-blue-950/30 p-1.5 rounded-lg">
            <ArrowUpRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 3. Primary Workspace Area (Two Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Lead Pipeline and files management */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 md:p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-1.5">
              <span>Sourced Applications Registry</span>
              <span className="text-xs bg-slate-100 dark:bg-slate-850 px-2 py-0.5 rounded-full text-slate-500 font-normal">
                {filteredLeads.length} items
              </span>
            </h3>

            {/* Filter controls */}
            <div className="flex flex-col md:flex-row gap-2.5 mb-4">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input 
                  type="text"
                  placeholder="Query customer, app no, location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9.5 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-xl focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 text-slate-700 dark:text-slate-100"
                />
              </div>

              {/* Status Select */}
              <div className="flex gap-2">
                <select 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-300 focus:outline-none"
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

                {/* Type select */}
                <select 
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-300 focus:outline-none"
                >
                  <option value="All">All Loan Types</option>
                  <option value="Home Loan">Home Loan</option>
                  <option value="Loan Against Property">Loan Against Property</option>
                  <option value="Business Loan">Business Loan</option>
                  <option value="Personal Loan">Personal Loan</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Sourced leads table / list */}
            {filteredLeads.length === 0 ? (
              <div className="p-10 border border-dashed border-slate-100 dark:border-slate-800 rounded-xl text-center space-y-2">
                <p className="text-slate-400 text-xs">No customer leads found matching filters.</p>
                {searchTerm && (
                  <button 
                    onClick={() => { setSearchTerm(''); setStatusFilter('All'); setTypeFilter('All'); }}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    Reset Sourcing Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLeads.map((lead) => {
                  const isSelected = selectedLead?.id === lead.id;

                  return (
                    <div 
                      key={lead.id}
                      className={`py-3.5 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 transition-colors px-1 cursor-pointer rounded-lg ${
                        isSelected ? 'bg-blue-50/20 dark:bg-blue-950/10' : 'hover:bg-slate-50/40 dark:hover:bg-slate-800/10'
                      }`}
                      onClick={() => setSelectedLead(isSelected ? null : lead)}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{lead.applicantName}</h4>
                          <span className={`text-[10px] font-bold px-2 py-0.5 border rounded-full ${getStatusColor(lead.status)}`}>
                            {lead.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 font-mono">
                          <span>{lead.applicationNumber}</span>
                          <span>•</span>
                          <span>{lead.loanType}</span>
                          <span>•</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">₹{lead.amount.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end md:self-center">
                        <span className="text-[10px] text-slate-400 block font-mono">
                          {lead.date}
                        </span>
                        <ChevronRight className={`w-4 h-4 text-slate-350 transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Lead Expansion Details Drawer */}
          <AnimatePresence>
            {selectedLead && (
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 15 }}
                className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-lg space-y-5"
              >
                {/* Header */}
                <div className="flex justify-between items-start gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <span className="text-[10px] font-bold font-mono text-blue-600 dark:text-blue-400 uppercase tracking-widest">Selected Lead Details</span>
                    <h3 className="text-base font-black text-slate-800 dark:text-slate-100">{selectedLead.applicantName}</h3>
                    <p className="text-[11px] text-slate-400">Application Serial: {selectedLead.applicationNumber} ({selectedLead.location})</p>
                  </div>
                  <button 
                    onClick={() => setSelectedLead(null)}
                    className="p-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Left: General params & contact channel */}
                  <div className="space-y-3.5">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">Compliance & Sourcing Status</span>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl">
                        <span className="text-slate-400">Mobile No:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {selectedLead.mobile}
                        </span>
                      </div>
                      <div className="flex justify-between p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl">
                        <span className="text-slate-400">Email Address:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {selectedLead.email}
                        </span>
                      </div>
                      <div className="flex justify-between p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl">
                        <span className="text-slate-400">Date Sourced:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200 font-mono">
                          {selectedLead.date}
                        </span>
                      </div>
                      <div className="flex justify-between p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl">
                        <span className="text-slate-400">Requested Amount:</span>
                        <span className="font-extrabold text-blue-600 dark:text-blue-400 font-mono">
                          ₹{selectedLead.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    {/* Sourcing notes */}
                    <div className="bg-amber-50/40 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/40 rounded-2xl p-4 text-xs">
                      <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-bold mb-1">
                        <Info className="w-4 h-4" /> Sourcing Agent Logs
                      </div>
                      <p className="text-slate-600 dark:text-slate-350 italic text-[11px]">{selectedLead.notes || 'No active notes.'}</p>
                    </div>

                    {/* Rejection reason placeholder */}
                    {selectedLead.status === 'Rejected' && selectedLead.rejectionReason && (
                      <div className="bg-rose-55 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-2xl p-4 text-xs space-y-1">
                        <div className="text-rose-700 dark:text-rose-450 font-bold">Manager Rejection Reason</div>
                        <p className="text-slate-600 dark:text-slate-350 italic text-[11px]">"{selectedLead.rejectionReason}"</p>
                      </div>
                    )}
                  </div>

                  {/* Right: Adaptive Document Upload Checklist based on business vs salaried */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                      <span>Mandatory KYC Documents Checklist</span>
                      <span className="text-[9px] bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 px-1.5 py-0.2 rounded-full font-bold font-mono">
                        {selectedLead.documents.filter(d => d.status === 'Uploaded').length}/{selectedLead.documents.filter(d => d.required).length} COMPLETED
                      </span>
                    </div>

                    <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                      {selectedLead.documents.map((doc) => {
                        const isUploaded = doc.status === 'Uploaded';

                        return (
                          <div 
                            key={doc.id}
                            className={`p-2.5 border rounded-xl flex items-center justify-between text-xs transition-colors hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer ${
                              isUploaded 
                                ? 'bg-emerald-50/20 border-emerald-100 dark:bg-emerald-950/10 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-400' 
                                : 'bg-slate-50 border-slate-100 dark:bg-slate-950 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                            onClick={() => {
                              setCurrentSelectedLeadForDoc(selectedLead);
                              setDocViewerDoc(doc);
                            }}
                          >
                            <div className="flex items-center gap-2 truncate pr-2">
                              {isUploaded ? (
                                <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                              ) : (
                                <span className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${doc.required ? 'bg-amber-400 animate-pulse' : 'bg-slate-300'}`} />
                              )}
                              <div className="truncate text-left">
                                <p className="font-bold truncate text-[11px]">{doc.name}</p>
                                {isUploaded && doc.fileName && (
                                  <p className="text-[9px] font-mono text-slate-400 truncate mt-0.5">{doc.fileName}</p>
                                )}
                              </div>
                            </div>

                            <span className="p-1 px-2 border dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors text-[9px] font-bold uppercase rounded-lg flex items-center gap-1">
                              <Upload className="w-3 h-3" /> {isUploaded ? 'View pdf' : 'Upload File'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Audit trail sequence in Lead Expansion */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block mb-2">Internal Sourcing History Matrix</span>
                  
                  <div className="space-y-2 max-h-[140px] overflow-y-auto font-mono text-[10px] text-slate-500">
                    {selectedLead.history.slice().reverse().map((h) => (
                      <div key={h.id} className="flex gap-2 p-1.5 hover:bg-slate-5 p-1.5 transition-colors">
                        <span className="text-slate-400 shrink-0">{h.date.substring(5, 16)}</span>
                        <span className="text-blue-600 dark:text-blue-400 shrink-0">[{h.action}]</span>
                        <span className="text-slate-700 dark:text-slate-300 font-bold shrink-0">{h.user}:</span>
                        <span className="text-slate-650 dark:text-slate-400 italic font-sans">{h.notes}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right 1 Column: Sourcing reminders & active Inbox messages */}
        <div className="space-y-4">
          {/* Active messages query from manager */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-blue-500" />
              <span>Manager Tasks & Queries</span>
              {messages.filter(m => m.receiverId === agent.id || m.receiverId === 'all').length > 0 && (
                <span className="text-[10px] bg-red-100 text-red-650 font-bold px-2 py-0.5 rounded-full">
                  {messages.filter(m => m.receiverId === agent.id || m.receiverId === 'all').length}
                </span>
              )}
            </h3>

            <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-1">
              {messages.filter(m => m.receiverId === agent.id || m.receiverId === 'all').length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 font-medium">
                  No pending queries from manager in Inbox.
                </div>
              ) : (
                messages.filter(m => m.receiverId === agent.id || m.receiverId === 'all').map((msg) => {
                  const hasReplied = msg.replies && msg.replies.some(r => r.senderId === agent.id);

                  return (
                    <div 
                      key={msg.id}
                      onClick={() => setActiveMessage(activeMessage?.id === msg.id ? null : msg)}
                      className={`p-3 border rounded-2xl cursor-pointer text-xs transition-all ${
                        activeMessage?.id === msg.id
                          ? 'border-blue-600 bg-blue-50/20 dark:bg-blue-950/15 shadow-xs'
                          : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1 bg-slate-100 dark:bg-slate-900 shrink-0 p-1 rounded">
                        <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                          From: {msg.senderName}
                        </span>
                        <span className="text-[9px] font-mono text-slate-400">{msg.date.substring(5, 16)}</span>
                      </div>
                      
                      <h4 className="font-semibold text-slate-850 dark:text-slate-100 mb-1">{msg.title}</h4>
                      <p className="text-slate-500 text-[11px] dark:text-slate-400 line-clamp-2 italic mb-2">"{msg.content}"</p>
                      
                      {msg.leadId && msg.leadName && (
                        <div className="text-[9px] bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded inline-block font-mono mb-1">
                           Ref Case: {msg.leadName}
                        </div>
                      )}

                      <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-dashed border-slate-100 dark:border-slate-800 text-[10px]">
                        <span className={`font-semibold ${hasReplied ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                          {hasReplied ? 'Replied to Manager' : 'Reply Pending'}
                        </span>
                        <span className="text-blue-600 dark:text-blue-400 hover:underline">Click to Respond</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick tips about guidelines */}
          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 space-y-3.5">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> General Loan Guidelines Checklist
            </h4>
            <div className="space-y-2 text-[11px] text-slate-500 leading-relaxed">
              <p>1. Co-Applicant details mandatorily required for Home and LAP (Loan Against Property) applications.</p>
              <p>2. Complete bank statements must strictly represent the last 12 continuous calendar months for SME applicants.</p>
              <p>3. Salary slips must carry corporate employer stamps for quick loan approvals.</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Multi-Step Loan Application Sourcing Wizard Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-3xl border border-slate-150 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">₹</span>
                <div>
                  <h4 className="text-sm font-bold text-slate-855 dark:text-slate-101">Loan Sourcing Wizard</h4>
                  <p className="text-[10px] text-slate-400">Step {formStep} of 2 • Client Checklist Qualification</p>
                </div>
              </div>
              <button 
                onClick={() => setShowSubmitModal(false)}
                className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Steps panel */}
            <form onSubmit={handleAddNewLeadSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              {formStep === 1 ? (
                /* STEP 1: select loan type and basic fields */
                <div className="space-y-4 animate-slideIn">
                  <div className="space-y-2 border-b border-slate-100 dark:border-slate-850 pb-3">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block">Step 1: Select Loan Type Option</span>
                    <p className="text-[11px] text-slate-400">The document checklists and submission criteria will dynamically adapt to this selection.</p>
                    
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-2">
                      {(['Home Loan', 'Loan Against Property', 'Business Loan', 'Personal Loan', 'Other'] as LoanType[]).map((type) => (
                        <button 
                          key={type}
                          type="button"
                          onClick={() => setFormLoanType(type)}
                          className={`p-2.5 text-[10px] font-bold rounded-xl border text-center transition-all ${
                            formLoanType === type 
                              ? 'bg-blue-600 border-blue-600 text-white shadow-xs' 
                              : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-750 dark:text-slate-350 hover:bg-slate-50/50'
                          }`}
                        >
                          {type.replace('Loan', '')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Form parameters */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Employment Type */}
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Employment Sourcing Tag</label>
                      <select 
                        value={formEmploymentType}
                        onChange={(e) => setFormEmploymentType(e.target.value as 'Salaried' | 'Business')}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
                      >
                        <option value="Salaried">Salaried Applicant</option>
                        <option value="Business">Self-Employed / Business Entity</option>
                      </select>
                    </div>

                    {/* Sourced Value Amount */}
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Requested Loan Amount (INR)</label>
                      <input 
                        type="number"
                        required
                        placeholder="e.g. 1500000 for 15 Lakhs"
                        value={formAmount}
                        onChange={(e) => setFormAmount(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-850 rounded-xl"
                      />
                    </div>

                    {/* Applicant Name */}
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Applicant Name *</label>
                      <input 
                        type="text"
                        required
                        placeholder="Full name as listed on PAN Card"
                        value={formApplicantName}
                        onChange={(e) => setFormApplicantName(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-850 rounded-xl"
                      />
                    </div>

                    {/* Co-Applicant */}
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Co-Applicant Name (Recommended)</label>
                      <input 
                        type="text"
                        placeholder="Full co-signer name"
                        value={formCoApplicantName}
                        onChange={(e) => setFormCoApplicantName(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-850 rounded-xl"
                      />
                    </div>

                    {/* Mobile */}
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Client Mobile *</label>
                      <input 
                        type="tel"
                        required
                        placeholder="10-digit primary phone"
                        value={formMobile}
                        onChange={(e) => setFormMobile(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-855 rounded-xl"
                      />
                    </div>

                    {/* PAN Card */}
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">PAN Number *</label>
                      <input 
                        type="text"
                        required
                        placeholder="e.g. ABCDE1234F"
                        value={formPanNumber}
                        onChange={(e) => setFormPanNumber(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-850 rounded-xl"
                      />
                    </div>
                    {/* Aadhaar Card */}
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Aadhaar Number *</label>
                      <input 
                        type="text"
                        required
                        placeholder="e.g. 1234 5678 9012"
                        value={formAadhaarNumber}
                        onChange={(e) => setFormAadhaarNumber(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-850 rounded-xl"
                      />
                    </div>
                    {/* ITR Filed */}
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={formItrFiled}
                            onChange={(e) => setFormItrFiled(e.target.checked)}
                            className="h-4 w-4"
                        />
                        <label className="text-[10px] uppercase font-bold text-slate-400">ITR Filed?</label>
                    </div>

                    {/* Email */}
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Client Email Address</label>
                      <input 
                        type="email"
                        placeholder="name@gmail.com"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-855 rounded-xl"
                      />
                    </div>

                    {/* Location */}
                    <div className="md:col-span-2">
                      <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Demographic Sourcing Location *</label>
                      <input 
                        type="text"
                        required
                        placeholder="e.g. Wakad, Pune, Maharashtra"
                        value={formLocation}
                        onChange={(e) => setFormLocation(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-855 rounded-xl animate-fadeIn"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button 
                      type="button"
                      onClick={() => {
                        if (!formApplicantName || !formMobile || !formAmount || !formLocation) {
                          alert('Kindly input applicant details first.');
                          return;
                        }
                        setFormStep(2);
                      }}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5"
                    >
                      Continue to Documents Checklist <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                /* STEP 2: display dynamically compiled checklist */
                <div className="space-y-4 animate-slideIn">
                  <div className="space-y-1.5 border-b border-slate-100 dark:border-slate-850 pb-3">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-blue-500 block">Step 2: Review Sourcing Checklists</span>
                    <h5 className="text-xs font-black text-slate-800 dark:text-slate-100">
                      We have compiled compliance parameters for: {formLoanType} ({formEmploymentType})
                    </h5>
                    <p className="text-[11px] text-slate-400">
                      Required files will be generated as Pending. Sourcing agent can upload PDF sheets inside list detail once created.
                    </p>
                  </div>

                  <div className="space-y-2 bg-slate-50 dark:bg-slate-950 p-4 border border-slate-100 dark:border-slate-800 rounded-2xl max-h-[220px] overflow-y-auto">
                    {getDefaultDocuments(formLoanType, formEmploymentType).map((doc, idx) => (
                      <div key={doc.id} className="flex justify-between items-center text-xs p-1">
                        <span className="text-slate-700 dark:text-slate-350 pr-2 truncate">• {doc.name}</span>
                        <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                          doc.required ? 'bg-red-50 text-red-600 dark:bg-red-950/20' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                        }`}>
                          {doc.required ? 'Mandatory' : 'Optional'}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Custom documents */}
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Add Custom Checklist Item</label>
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        placeholder="Document Name"
                        value={newDocName}
                        onChange={(e) => setNewDocName(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
                      />
                      <button 
                        type="button"
                        onClick={() => {
                          if(!newDocName) return;
                          setCustomDocuments([...customDocuments, { id: `cust_${Date.now()}`, name: newDocName, required: false, status: 'Pending' }]);
                          setNewDocName('');
                        }}
                        className="bg-slate-800 text-white font-bold text-xs px-4 rounded-xl"
                      >Add</button>
                    </div>
                    {customDocuments.map(doc => (
                      <div key={doc.id} className="flex justify-between items-center text-[10px] p-2 bg-slate-100 rounded-lg">
                        <span>{doc.name} (Custom)</span>
                        <button type="button" onClick={() => setCustomDocuments(customDocuments.filter(d => d.id !== doc.id))} className="text-rose-500 font-bold">Remove</button>
                      </div>
                    ))}
                  </div>

                  {/* Additional notes field */}
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Additional file comment / follow-ups</label>
                    <textarea 
                      placeholder="e.g. Client needs urgent approval within 48 hours for booking discount..."
                      value={formNotes}
                      onChange={(e) => setFormNotes(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl h-18 outline-none focus:border-blue-550"
                    />
                  </div>

                  <div className="pt-2 flex justify-between">
                    <button 
                      type="button"
                      onClick={() => setFormStep(1)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-770 dark:text-slate-200 font-bold text-xs rounded-xl"
                    >
                      Back
                    </button>
                    <button 
                      type="submit"
                      className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl"
                    >
                      Submit Case Application
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* 5. In-box query detail expansion modal */}
      {activeMessage && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl border border-slate-150 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-4 bg-slate-50 dark:bg-slate-800/40 font-bold">
              <span className="text-xs text-slate-800 dark:text-slate-100">Message Channel with {activeMessage.senderName}</span>
              <button 
                onClick={() => setActiveMessage(null)}
                className="p-1 rounded-full hover:bg-slate-200 dark:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 flex-1 overflow-y-auto max-h-[350px]">
              <div className="bg-slate-50 dark:bg-slate-950 p-4 border border-slate-100 dark:border-slate-800 rounded-2xl relative block">
                <span className="p-1 bg-blue-50 dark:bg-blue-950/30 text-blue-600 text-[9px] font-bold rounded block mb-1 max-w-[120px] text-center">
                  MANAGER NOTES
                </span>
                <h4 className="text-xs font-bold text-slate-850 dark:text-slate-100 uppercase">{activeMessage.title}</h4>
                <p className="text-xs text-slate-655 dark:text-slate-350 italic mt-1 leading-relaxed">"{activeMessage.content}"</p>
                <span className="text-[9px] text-slate-400 block text-right mt-2">{activeMessage.date}</span>
              </div>

              {/* Replies list */}
              <div className="space-y-3">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block border-b pb-1 dark:border-slate-800">Reply History Matrix</span>
                {activeMessage.replies && activeMessage.replies.length === 0 ? (
                  <p className="text-[10px] text-slate-400 italic">No reply registered yet. Type response in form below.</p>
                ) : (
                  activeMessage.replies?.map((rep) => (
                    <div 
                      key={rep.id} 
                      className={`p-3 rounded-2xl border text-xs text-left ${rep.senderRole === 'Manager'
                        ? 'bg-blue-50/10 border-blue-100 dark:bg-blue-950/5 dark:border-blue-900/10 text-slate-650'
                        : 'bg-emerald-50/10 border-emerald-100 dark:bg-emerald-950/5 dark:border-emerald-900/10 text-slate-650 ml-6'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1 font-bold text-[10px]">
                        <span>{rep.senderName} ({rep.senderRole})</span>
                        <span className="text-slate-400 font-normal">{rep.date.substring(5, 16)}</span>
                      </div>
                      <p className="italic font-mono leading-relaxed">"{rep.content}"</p>
                    </div>
                  ))
                )}
              </div>

              {/* Reply entry */}
              <form onSubmit={handleReplySubmit} className="pt-2 border-t dark:border-slate-800 space-y-2">
                <label className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block">Respond back to Manager</label>
                <input 
                  type="text"
                  required
                  placeholder="Type clear reply here (e.g., 'PDF verified and loaded on server')"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-blue-550 outline-none"
                />
                <button 
                  type="submit"
                  className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" /> Transmit Response
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 6. Document Viewer Overlay Modal */}
      {docViewerDoc && currentSelectedLeadForDoc && (
        <DocumentViewerModal 
          document={docViewerDoc}
          onClose={() => {
            setDocViewerDoc(null);
            setCurrentSelectedLeadForDoc(null);
          }}
          onVerify={handleDocumentSimulation}
        />
      )}
    </div>
  );
};
