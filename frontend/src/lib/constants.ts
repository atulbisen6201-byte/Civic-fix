import { ComplaintCategory, ComplaintPriority, ComplaintStatus, User } from '../types';

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Roads and Footpaths',
  'Garbage and Cleanliness',
  'Water Supply',
  'Drainage and Sewage',
  'Streetlights and Public Electricity',
  'Parks and Public Facilities',
  'Traffic and Public Safety',
  'Environment and Fallen Trees',
  'Other Civic Issues',
];

export const COMPLAINT_STATUSES: { value: ComplaintStatus; label: string }[] = [
  { value: 'reported', label: 'Reported' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'reopened', label: 'Reopened' },
  { value: 'rejected', label: 'Rejected' },
];

export const COMPLAINT_PRIORITIES: { value: ComplaintPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const MUNICIPAL_DEPARTMENTS = [
  'Public Works Department (PWD)',
  'Solid Waste Management',
  'Water Supply & Sewerage Board',
  'Electricity & Street Lighting',
  'Parks & Horticulture',
  'Traffic & Urban Mobility',
  'Environmental Protection Cell',
];

// Sample defect images for testing photo uploads easily
export const SAMPLE_DEFECT_PHOTOS = [
  {
    title: 'Severe Pothole',
    url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80',
    category: 'Roads and Footpaths',
  },
  {
    title: 'Overflowing Waste Dumpster',
    url: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&w=800&q=80',
    category: 'Garbage and Cleanliness',
  },
  {
    title: 'Broken Main Pipeline',
    url: 'https://images.unsplash.com/photo-1541888946425-d0fbb1861593?auto=format&fit=crop&w=800&q=80',
    category: 'Water Supply',
  },
  {
    title: 'Flooded Storm Drain',
    url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80',
    category: 'Drainage and Sewage',
  },
  {
    title: 'Outage on Streetlights',
    url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=800&q=80',
    category: 'Streetlights and Public Electricity',
  },
  {
    title: 'Damaged Park Equipment',
    url: 'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?auto=format&fit=crop&w=800&q=80',
    category: 'Parks and Public Facilities',
  },
];

// Demo personas for instant prototype testing and verification
export const DEMO_USERS: Record<string, User> = {
  citizen: {
    id: 'user-citizen-01',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    role: 'citizen',
    phone: '+91 98765 43210',
    avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80',
    created_at: '2025-01-15T09:00:00Z',
  },
  admin: {
    id: 'user-admin-01',
    name: 'Elena Rostova',
    email: 'elena.admin@civicfix.gov',
    role: 'admin',
    department: 'Central Municipal Operations',
    avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&q=80',
    created_at: '2024-11-01T08:00:00Z',
  },
  staff: {
    id: 'user-staff-01',
    name: 'Vikram Patel',
    email: 'vikram.field@civicfix.gov',
    role: 'staff',
    department: 'Public Works Department (PWD)',
    phone: '+91 99887 76655',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
    created_at: '2025-02-01T10:30:00Z',
  },
};
