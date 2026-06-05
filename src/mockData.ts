import { Lead, User, InternalMessage, AuditLog, Notification, LoanType, LeadDocument } from './types';

// Helper to get relative dates based on current 2026-06-01 date
export const getRelativeDateString = (daysAgo: number): string => {
  const currentDate = new Date('2026-06-01T03:45:00Z');
  currentDate.setDate(currentDate.getDate() - daysAgo);
  return currentDate.toISOString().split('T')[0];
};

export const getRelativeDateTimeString = (daysAgo: number, hoursAgo = 0): string => {
  const currentDate = new Date('2026-06-01T03:45:00Z');
  currentDate.setDate(currentDate.getDate() - daysAgo);
  currentDate.setHours(currentDate.getHours() - hoursAgo);
  return currentDate.toISOString().replace('T', ' ').substring(0, 19);
};

// Default documents generator
export const getDefaultDocuments = (loanType: LoanType, employmentType: 'Salaried' | 'Business'): LeadDocument[] => {
  const baseDocs: LeadDocument[] = [
    { id: 'aadhaar_front', name: 'Aadhaar Card (Front)', required: true, status: 'Pending' },
    { id: 'aadhaar_back', name: 'Aadhaar Card (Back)', required: true, status: 'Pending' },
    { id: 'pan', name: 'PAN Card (Applicant & Co-Applicant)', required: true, status: 'Pending' },
    { id: 'bank_statement', name: '1 Year Bank Statement', required: true, status: 'Pending' },
    { id: 'utility_bill', name: 'Electricity Bill / Gas Receipt', required: true, status: 'Pending' },
    { id: 'property_docs', name: 'Property Documents (PDF Upload)', required: true, status: 'Pending' },
  ];

  if (loanType === 'Business Loan' || employmentType === 'Business') {
    return [
      ...baseDocs,
      { id: 'shop_act', name: 'Shop Act License', required: true, status: 'Pending' },
      { id: 'udyam', name: 'Udyam Aadhaar Certificate', required: true, status: 'Pending' },
      { id: 'rent_agreement', name: 'Rent Agreement', required: false, status: 'Pending' },
    ];
  } else if (employmentType === 'Salaried' || loanType === 'Personal Loan') {
    return [
      ...baseDocs,
      { id: 'salary_slips', name: 'Last 6 Months Salary Slips', required: true, status: 'Pending' },
      { id: 'rent_agreement', name: 'Rent Agreement', required: false, status: 'Pending' },
    ];
  } else {
    // Other / Default
    return [
      ...baseDocs,
      { id: 'income_proof', name: 'Form 16 / Income Tax Returns', required: false, status: 'Pending' },
    ];
  }
};

// Seeded Users - Clean Production State with ONLY Manager
export const SEEDED_USERS: User[] = [
  {
    id: 'mgr_1',
    username: 'kroy044@gmail.com',
    password: 'Ashkar123',
    name: 'Karan Roy',
    role: 'Manager',
    email: 'kroy044@gmail.com',
    mobile: '9518781414',
    permissions: ['all_access'],
    active: true,
    commissionRate: 1.0,
    createdAt: getRelativeDateString(0),
  }
];

// Seeded Leads - Removed all legacy data
export const SEEDED_LEADS: Lead[] = [];

// Seeded Internal Messages - Removed all legacy data
export const SEEDED_MESSAGES: InternalMessage[] = [];

// Seeded Notifications - Removed all legacy data
export const SEEDED_NOTIFICATIONS: Notification[] = [];

// Seeded Audit Logs - Removed all legacy data
export const SEEDED_AUDIT_LOGS: AuditLog[] = [];
