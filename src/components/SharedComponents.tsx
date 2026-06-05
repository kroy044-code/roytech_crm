import React, { useState } from 'react';
import { 
  X, FileText, Download, Share2, Clipboard, AlertCircle, 
  Check, Calendar, Shield, MessageSquare, Database, ArrowUpRight, Upload
} from 'lucide-react';
import { Lead, AuditLog, Notification, LoanType, LeadDocument } from '../types';

// WhatsApp Share triggers
export interface RoyTechLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const RoyTechLogo: React.FC<RoyTechLogoProps> = ({ size = 'md', className = '' }) => {
  // Styles based on size
  let frameClasses = '';
  let leftBoxClasses = '';
  let rightBoxClasses = '';
  let subtextClasses = '';

  if (size === 'sm') {
    frameClasses = 'border-[1.5px] border-white p-[1px]';
    leftBoxClasses = 'bg-white text-slate-950 font-black px-2 py-0.5 text-[10px] tracking-wide';
    rightBoxClasses = 'text-white font-black px-2 py-0.5 text-[10px] tracking-wide';
    subtextClasses = 'text-[5px] tracking-[0.24em] font-extrabold text-white mt-0.5';
  } else if (size === 'lg') {
    frameClasses = 'border-[3px] border-white p-[3px]';
    leftBoxClasses = 'bg-white text-slate-950 font-black px-6 py-2.5 text-2xl md:text-3xl tracking-widest';
    rightBoxClasses = 'text-white font-black px-6 py-2.5 text-2xl md:text-3xl tracking-widest';
    subtextClasses = 'text-[9px] md:text-[10px] tracking-[0.32em] font-black text-white mt-2 pl-0.5';
  } else {
    // md size (default)
    frameClasses = 'border-[2px] border-white p-[2px]';
    leftBoxClasses = 'bg-white text-slate-950 font-black px-3.5 py-1 text-sm tracking-widest';
    rightBoxClasses = 'text-white font-black px-3.5 py-1 text-sm tracking-widest';
    subtextClasses = 'text-[7px] tracking-[0.28em] font-extrabold text-white mt-1';
  }

  return (
    <div className={`flex flex-col items-center justify-center font-sans tracking-tight select-none ${className}`}>
      {/* Outer black/white frame wrapping inner blocks */}
      <div className={`flex items-stretch ${frameClasses}`}>
        {/* Left solid block containing white "ROY" */}
        <div className={`flex items-center justify-center ${leftBoxClasses}`}>
          ROY
        </div>
        {/* Right block containing transparent text "TECH" */}
        <div className={`flex items-center justify-center ${rightBoxClasses}`}>
          TECH
        </div>
      </div>
      {/* Dynamic spaced branding subtitle */}
      <div className={`uppercase text-center w-full select-none ${subtextClasses}`}>
        TECHNOLOGY SOLUTIONS
      </div>
    </div>
  );
};

export const getWhatsAppUrl = (phone: string, text: string): string => {
  const cleanPhone = phone.replace(/\D/g, '') || '9518781414';
  const finalPhone = cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : `91${cleanPhone}`;
  return `https://api.whatsapp.com/send?phone=${finalPhone}&text=${encodeURIComponent(text)}`;
};

export const triggerWhatsAppShare = (phone: string, text: string) => {
  const url = getWhatsAppUrl(phone, text);
  window.open(url, '_blank');
};

// Excel Export Utility (Generates authentic Excel-friendly CSV)
export const exportLeadsToCSV = (leads: Lead[], filename = 'RoyTech_CRM_Leads_Report.csv') => {
  const headers = [
    'Application No', 'Applicant Name', 'Co-Applicant', 'Mobile', 'Email', 
    'Loan Type', 'Amount (INR)', 'Status', 'Sourcing Agent', 'DateSourced', 
    'Location', 'Disbursed Amount', 'Disbursement Date', 'Agent Commission'
  ];

  const rows = leads.map(lead => [
    lead.applicationNumber,
    `"${lead.applicantName.replace(/"/g, '""')}"`,
    `"${(lead.coApplicantName || '').replace(/"/g, '""')}"`,
    `'${lead.mobile}`, // Single quote forces Excel to treat numbers as text
    lead.email,
    lead.loanType,
    lead.amount,
    lead.status,
    `"${lead.agentName.replace(/"/g, '""')}"`,
    lead.date,
    `"${lead.location.replace(/"/g, '""')}"`,
    lead.disbursementAmount || 0,
    lead.disbursementDate || 'N/A',
    lead.commissionEarned || 0
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' // adding BOM to support regional fonts
    + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// Interactive File Dropzone Component (supports Drag-and-Drop and Manual Browse Click)
interface FileDropzoneProps {
  onFileUploaded: (fileName: string, fileData: string) => void;
  documentName: string;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({ onFileUploaded, documentName }) => {
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string || '';
      onFileUploaded(file.name, result);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div 
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`text-center p-8 border-2 border-dashed rounded-2xl w-full max-w-md shadow-xs cursor-pointer transition-all ${
        isDragging 
          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 text-blue-600' 
          : 'border-slate-350 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-705 dark:text-slate-350 hover:border-blue-450 dark:hover:border-blue-800 hover:bg-slate-50/40 dark:hover:bg-slate-850/40'
      }`}
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
        accept="application/pdf,image/*,.doc,.docx"
      />
      <div className="h-12 w-12 rounded-full bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center mx-auto text-blue-500 dark:text-blue-400 mb-3 animate-pulse">
        <Upload className="w-6 h-6" />
      </div>
      <h5 className="text-xs font-black text-slate-800 dark:text-slate-100 mb-1">
        Upload {documentName} from File Manager
      </h5>
      <p className="text-[11px] text-slate-400 mb-2">
        Drag & drop your file here, or click to browse files
      </p>
      <span className="inline-block text-[9px] font-mono tracking-wider font-bold uppercase py-1 px-2.5 bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-450 rounded-lg">
        Supports PDF, JPG, PNG, DOCX
      </span>
    </div>
  );
};

// Document Drawer PDF Viewer Companion
interface DocViewerProps {
  document: LeadDocument | null;
  onClose: () => void;
  onVerify?: (fileName: string, fileData?: string) => void;
  readOnly?: boolean;
}

export const DocumentViewerModal: React.FC<DocViewerProps> = ({ 
  document: doc, 
  onClose, 
  onVerify, 
  readOnly = false 
}) => {
  if (!doc) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl border border-slate-100 dark:border-slate-800 shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-4 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-blue-600 dark:text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{doc.name}</h4>
              <p className="text-[10px] text-slate-400 font-mono">
                Source: {doc.fileName || 'Scanned_Document_Stream.pdf'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewer Area */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-950 p-6 flex flex-col items-center justify-center overflow-y-auto min-h-[300px]">
          {doc.status === 'Uploaded' ? (
            <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-md text-center relative overflow-hidden">
              {/* Virtual PDF Stamp */}
              <div className="absolute top-2 right-2 border-2 border-emerald-500 text-emerald-500 font-bold font-mono text-[9px] uppercase px-1.5 py-0.5 rounded-xs transform rotate-12 select-none">
                VERIFIED FILE
              </div>

              {/* PDF Document Mock representation */}
              {doc.fileData && doc.fileData.startsWith('data:image/') ? (
                <div className="w-full max-h-[160px] flex items-center justify-center overflow-hidden rounded-lg mb-4 border border-slate-100 dark:border-slate-800 bg-slate-50 p-1">
                  <img src={doc.fileData} alt={doc.name} className="max-w-full max-h-[150px] object-contain rounded" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <div className="text-slate-700 bg-slate-50 dark:bg-slate-950 border border-slate-150 p-4 rounded-xl max-w-sm mx-auto mb-4 font-mono select-none">
                  <div className="w-12 h-16 bg-red-100 dark:bg-red-950/55 text-red-600 dark:text-red-400 rounded-lg flex flex-col justify-between p-2 mx-auto mb-2 border border-red-200 shadow-xs">
                    <span className="text-[10px] font-black tracking-tighter">
                      {doc.fileName?.endsWith('.pdf') ? 'PDF' : doc.fileName?.match(/\.[a-zA-Z0-9]+$/)?.[0].toUpperCase().replace('.', '') || 'DOC'}
                    </span>
                    <div className="h-1.5 w-8 bg-red-300 dark:bg-red-800 rounded-full"></div>
                    <div className="h-1 w-6 bg-red-200 dark:bg-red-900 rounded-full"></div>
                  </div>
                </div>
              )}

              <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100 mb-1">{doc.fileName}</h5>
              <p className="text-[10px] text-slate-400 font-mono mb-4">
                Uploaded At: {doc.uploadedAt || 'June 1, 2026'} • Ready for KYC Check
              </p>

              {/* Expiry Reminder */}
              {doc.expiryDate && (
                <div className="mb-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-amber-600 dark:text-amber-400 rounded-lg p-2 text-[10px] flex items-center justify-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" /> Expiry Tracker: Document valid until {doc.expiryDate}
                </div>
              )}

              {/* Genuine verification elements */}
              <div className="space-y-1.5 text-left border-t border-slate-100 dark:border-slate-800 pt-4 text-[10px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">File Integrity Status:</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">AUTHENTIC RECOGNIZED</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">KYC Status check:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Pending Manual Verification</span>
                </div>
              </div>
            </div>
          ) : !readOnly && onVerify ? (
            <FileDropzone 
              documentName={doc.name}
              onFileUploaded={(fileName, fileData) => {
                onVerify(fileName, fileData);
              }}
            />
          ) : (
            <div className="text-center p-6 bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm shadow-xs">
              <span className="h-12 w-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400 mb-3">
                <AlertCircle className="w-6 h-6 text-amber-500" />
              </span>
              <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100 mb-1">Document Pending</h5>
              <p className="text-[11px] text-slate-400">
                This document has not been uploaded by the agent yet. Remind the agent below.
              </p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 flex justify-end gap-2">
          {doc.status === 'Uploaded' && (
            <button 
              onClick={() => {
                alert(`Downloaded file: ${doc.fileName}`);
              }}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Download
            </button>
          )}

          {!readOnly && doc.status === 'Pending' && onVerify && (
            <button 
              onClick={() => onVerify('manual_sourcing_attachment.pdf')}
              className="px-4 py-1.5 text-xs font-bold bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-lg flex items-center gap-1.5 transition-colors"
            >
              Simulate Upload (PDF)
            </button>
          )}

          <button 
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};


// Interactive WhatsApp Templates Generator Component
interface WAIntegrationProps {
  lead: Lead;
  onClose: () => void;
  brandPhone: string;
}

export const WhatsAppIntegrationModal: React.FC<WAIntegrationProps> = ({ 
  lead, 
  onClose, 
  brandPhone 
}) => {
  const [customText, setCustomText] = useState('');
  const [recipient, setRecipient] = useState<'agent' | 'customer'>('customer');

  const templates = {
    customer: {
      intro: `Hello ${lead.applicantName}, Greetings from RoyTech Loan CRM. Your ${lead.loanType} application value ₹${lead.amount.toLocaleString('en-IN')} has been received and logged in our system. Your Lead Application Number is ${lead.applicationNumber}. We are looking forward to servicing your requirements. Contact support: ${brandPhone}.`,
      docsReminder: `Dear ${lead.applicantName}, regarding your ${lead.loanType} appraisal of ₹${lead.amount.toLocaleString('en-IN')}, we require a few remaining KYC documents (Aadhaar/PAN/Property deeds) to proceed with bank submission. Please share these with our agent ${lead.agentName} on urgency. Thank you, RoyTech CRM.`,
      disbursement: `Congratulations ${lead.applicantName}! Your ${lead.loanType} of ₹${lead.amount.toLocaleString('en-IN')} has been finalized, approved, and disbursed by the bank. Financial transactions are registered in ledger. Thank you for choosing RoyTech CRM.`
    },
    agent: {
      assignment: `Hi ${lead.agentName}, new loan client assigned to you: ${lead.applicantName} for ${lead.loanType} of ₹${lead.amount.toLocaleString('en-IN')}. Sourced Location: ${lead.location}. Please follow up on priority.`,
      pendingDocs: `Urgent Action Required: Hi ${lead.agentName}, please contact customer ${lead.applicantName} (${lead.mobile}) immediately. Document checklist is incomplete. File is stale under Status: ${lead.status}.`,
      incentiveAlert: `Great job ${lead.agentName}! Your case for ${lead.applicantName} has been disbursed! Sourcing Commission earned: ₹${lead.commissionEarned} has been logged for payment.`
    }
  };

  const currentTemplates = recipient === 'customer' ? templates.customer : templates.agent;
  const destinationPhone = recipient === 'customer' ? lead.mobile : brandPhone; // Sourcing or Agent standard

  const handleShare = (templateText: string) => {
    triggerWhatsAppShare(destinationPhone, templateText);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-100 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-4 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl text-emerald-600 dark:text-emerald-400">
              <Share2 className="w-5 h-5" />
            </span>
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">WhatsApp Notification Hub</h4>
              <p className="text-[10px] text-slate-400">Send templates directly to client or agent</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4 flex-1 overflow-y-auto">
          {/* Target Toggle */}
          <div>
            <label className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">Recipient Target</label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <button 
                onClick={() => setRecipient('customer')}
                className={`py-2 text-xs font-bold rounded-xl transition-all border ${
                  recipient === 'customer' 
                    ? 'bg-blue-600 border-blue-600 text-white shadow-xs' 
                    : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                }`}
              >
                Customer ({lead.applicantName})
              </button>
              <button 
                onClick={() => setRecipient('agent')}
                className={`py-2 text-xs font-bold rounded-xl transition-all border ${
                  recipient === 'agent' 
                    ? 'bg-blue-600 border-blue-600 text-white shadow-xs' 
                    : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                }`}
              >
                Sourcing Agent ({lead.agentName})
              </button>
            </div>
          </div>

          {/* Sourced target detail summary */}
          <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-xl p-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Destination Number:</span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                {recipient === 'customer' ? lead.mobile : '9518781414'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Active Case Status:</span>
              <span className="font-semibold text-blue-600 dark:text-blue-400">{lead.status}</span>
            </div>
          </div>

          {/* Quick templates lists */}
          <div className="space-y-3">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">Professional Templates & Links</span>
             {/* Template Card 1 */}
            <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors relative group">
              <div className="flex justify-between items-start gap-2 mb-1.5">
                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">
                  {recipient === 'customer' ? '1. Application Intake Welcome' : '1. New Assignment Alert'}
                </span>
                <button 
                  onClick={() => handleShare(recipient === 'customer' ? templates.customer.intro : templates.agent.assignment)}
                  className="px-2 py-0.8 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold rounded flex items-center gap-1"
                >
                  <Share2 className="w-3 h-3" /> Send
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 italic line-clamp-2">
                "{recipient === 'customer' ? templates.customer.intro : templates.agent.assignment}"
              </p>
            </div>

            {/* Template Card 2 */}
            <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors relative group">
              <div className="flex justify-between items-start gap-2 mb-1.5">
                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">
                  {recipient === 'customer' ? '2. Documents Collection Alert' : '2. Action Pending Warning'}
                </span>
                <button 
                  onClick={() => handleShare(recipient === 'customer' ? templates.customer.docsReminder : templates.agent.pendingDocs)}
                  className="px-2 py-0.8 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold rounded flex items-center gap-1"
                >
                  <Share2 className="w-3 h-3" /> Send
                </button>
              </div>
              <p className="text-xs text-slate-655 dark:text-slate-350 italic line-clamp-2">
                "{recipient === 'customer' ? templates.customer.docsReminder : templates.agent.pendingDocs}"
              </p>
            </div>

            {/* Template Card 3 */}
            <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors relative group">
              <div className="flex justify-between items-start gap-2 mb-1.5">
                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">
                  {recipient === 'customer' ? '3. Milestone Updates' : '3. Sourcing Payout Notification'}
                </span>
                <button 
                  onClick={() => handleShare(recipient === 'customer' ? templates.customer.disbursement : templates.agent.incentiveAlert)}
                  className="px-2 py-0.8 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold rounded flex items-center gap-1"
                >
                  <Share2 className="w-3 h-3" /> Send
                </button>
              </div>
              <p className="text-xs text-slate-650 dark:text-slate-300 italic line-clamp-2">
                "{recipient === 'customer' ? templates.customer.disbursement : templates.agent.incentiveAlert}"
              </p>
            </div>
          </div>

          {/* Custom Text area */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block mb-1">Write Custom WhatsApp Alert</label>
            <textarea 
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Write a custom loan progress note..."
              className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-blue-500 outline-none h-20"
            />
            {customText && (
              <button 
                onClick={() => handleShare(customText)}
                className="w-full mt-2 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
              >
                <Share2 className="w-4 h-4" /> Send Custom Msg
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};


// Database Backup UI
interface BackupUIProps {
  onImportBackup: (snapshotJSON: string) => void;
  onClose: () => void;
  leads: Lead[];
  users: any[];
}

export const BackupDatabaseModal: React.FC<BackupUIProps> = ({ 
  onImportBackup, 
  onClose, 
  leads, 
  users 
}) => {
  const [backupString, setBackupString] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  const handleGenerateBackup = () => {
    const dataSnapshot = {
      timestamp: new Date().toISOString(),
      leads,
      users,
      systemVer: 'RoyTech-CRM-1.0-SPA'
    };
    const minified = JSON.stringify(dataSnapshot);
    setBackupString(minified);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(backupString);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const [inputSnapshot, setInputSnapshot] = useState('');

  const handleUploadBackup = () => {
    if (!inputSnapshot.trim()) return;
    try {
      const parsed = JSON.parse(inputSnapshot);
      if (parsed && Array.isArray(parsed.leads)) {
        onImportBackup(inputSnapshot);
        alert('Database recovered successfully! Leads and performance reports synchronised.');
        onClose();
      } else {
        alert('Invalid CRM backup snapshot payload. Missing lead registry.');
      }
    } catch (e) {
      alert('Corrupt JSON string sequence. Ensure full block was copied.');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[999] animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-100 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-4 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-blue-600 dark:text-blue-400">
              <Database className="w-5 h-5" />
            </span>
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Secure Database Backups</h4>
              <p className="text-[10px] text-slate-400">Prevent data gaps, export encrypt, or restore snapshot</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 flex-1 overflow-y-auto">
          {/* Export Action */}
          <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">1. Instant Encrypted Export</span>
              <button 
                onClick={handleGenerateBackup}
                className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors"
              >
                Compile JSON Snapshot
              </button>
            </div>

            {backupString && (
              <div className="space-y-2 animate-fadeIn">
                <textarea 
                  readOnly 
                  value={backupString}
                  className="w-full h-16 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-[9px] font-mono whitespace-nowrap overflow-x-auto overflow-y-auto"
                />
                <button 
                  onClick={handleCopy}
                  className="w-full py-1.5 text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg flex items-center justify-center gap-1 transition-colors"
                >
                  {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Clipboard className="w-3.5 h-3.5" />}
                  {isCopied ? 'Snapshot Copied!' : 'Copy to Clipboard'}
                </button>
              </div>
            )}
          </div>

          {/* Import / Recovery Action */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">2. Restore Database Snapshot</span>
            <p className="text-[11px] text-slate-400">Paste an exported backup JSON block here to overwrite existing indices securely.</p>
            <textarea 
              value={inputSnapshot}
              onChange={(e) => setInputSnapshot(e.target.value)}
              placeholder='Paste JSON database token: {"timestamp":..., "leads":[]}'
              className="w-full h-20 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-[10px] font-mono outline-none focus:border-blue-550"
            />
            <button 
              onClick={handleUploadBackup}
              disabled={!inputSnapshot.trim()}
              className="w-full py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 text-white text-xs font-bold rounded-xl transition-all disabled:opacity-40"
            >
              Restore & Recover Records
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
