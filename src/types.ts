/**
 * RoyTech Loan CRM - Types Definition
 */

export type LoanType = 'Home Loan' | 'Loan Against Property' | 'Business Loan' | 'Personal Loan' | 'Other';

export type LeadStatus = 
  | 'New Lead'
  | 'Contacted'
  | 'Documents Pending'
  | 'Under Verification'
  | 'Approved'
  | 'Rejected'
  | 'Disbursed';

export interface LeadDocument {
  id: string;
  name: string;
  required: boolean;
  status: 'Pending' | 'Uploaded';
  fileName?: string;
  fileData?: string; // Base64 representation or mock url
  uploadedAt?: string;
  expiryDate?: string;
}

export interface LeadHistoryItem {
  id: string;
  date: string;
  action: string;
  user: string;
  role: 'Manager' | 'Agent';
  notes?: string;
}

export interface Lead {
  id: string;
  applicationNumber: string;
  applicantName: string;
  coApplicantName?: string;
  mobile: string;
  email: string;
  panNumber?: string;
  aadhaarNumber?: string;
  itrFiled?: boolean;
  loanType: LoanType;
  amount: number; // in INR / Rupees
  status: LeadStatus;
  agentId: string;
  agentName: string;
  date: string; // YYYY-MM-DD
  location: string;
  documents: LeadDocument[];
  history: LeadHistoryItem[];
  notes: string;
  rejectionReason?: string;
  disbursementAmount?: number;
  disbursementDate?: string;
  commissionEarned?: number; // Agent commission
  incentiveEarned?: number;  // Employee incentive
  commissionPaid?: boolean;
}

export type UserRole = 'Manager' | 'Agent';

export interface User {
  id: string;
  username: string; // Or login ID
  password?: string; // Predefined access key
  name: string;
  role: UserRole;
  email: string;
  mobile: string;
  permissions: string[]; // e.g. ['create_lead', 'edit_all_leads', 'delete_lead', 'manage_agents']
  active: boolean;
  commissionRate: number; // e.g., 0.5 for 0.5% of disbursed amount
  createdAt: string;
}

export interface InternalMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  receiverId: string; // 'all' or specific user ID
  receiverName: string;
  title: string;
  content: string;
  leadId?: string; // Reference to optional lead
  leadName?: string;
  date: string;
  read: boolean;
  replies?: Array<{
    id: string;
    senderId: string;
    senderName: string;
    senderRole: UserRole;
    content: string;
    date: string;
  }>;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: string;
  details: string;
  ipAddress?: string;
}

export interface Notification {
  id: string;
  userId: string; // 'all' or user ID
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'reminder';
  date: string;
  read: boolean;
}
