export const initialIssues = [];

export const staffMembers = [
  {
    id: 'staff-01',
    name: 'Vikram Patel',
    email: 'vikram.field@civicfix.gov',
    phone: '+91 99887 76655',
    department: 'Public Works Department (PWD)',
    role: 'Senior Field Engineer',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
    activeTicketsCount: 0,
    resolvedTicketsCount: 0,
    status: 'On Field Duty'
  },
  {
    id: 'staff-02',
    name: 'Anil Kumar',
    email: 'anil.water@civicfix.gov',
    phone: '+91 98112 33445',
    department: 'Water Supply & Sewerage Board',
    role: 'Lead Hydro Engineer',
    avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200',
    activeTicketsCount: 0,
    resolvedTicketsCount: 0,
    status: 'Available'
  },
  {
    id: 'staff-201',
    name: 'Ramesh Verma',
    email: 'ramesh.verma@civicfix.gov',
    phone: '+91 98765 43210',
    department: 'Public Works Department (PWD)',
    role: 'Senior Road Inspector',
    avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
    activeTicketsCount: 0,
    resolvedTicketsCount: 0,
    status: 'On Field Duty'
  },
  {
    id: 'staff-202',
    name: 'Sunita Rao',
    email: 'sunita.rao@civicfix.gov',
    phone: '+91 98765 43211',
    department: 'Solid Waste Management (SWM)',
    role: 'Sanitation Officer',
    avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200',
    activeTicketsCount: 0,
    resolvedTicketsCount: 0,
    status: 'Available'
  },
  {
    id: 'staff-203',
    name: 'Karan Singh',
    email: 'karan.singh@civicfix.gov',
    phone: '+91 98765 43212',
    department: 'Water Supply & Sewerage Board',
    role: 'Lead Hydro Engineer',
    avatar_url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=200',
    activeTicketsCount: 0,
    resolvedTicketsCount: 0,
    status: 'Available'
  }
];

export const notifications = [];
export let staffInvitationsStore = [];

export let issuesStore = [...initialIssues];
export let notificationsStore = [...notifications];
