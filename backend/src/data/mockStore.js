export const initialIssues = [
  {
    id: 'issue-1',
    ticket_number: 'CF-2026-0001',
    title: 'Deep hazardous pothole on MG Road near Junction',
    description: 'A large crater-like pothole has developed after recent heavy rains causing vehicle damage and traffic congestion.',
    category: 'Roads and Footpaths',
    status: 'in_progress',
    priority: 'urgent',
    location: {
      address: 'Near Metro Station Pillar 142, MG Road, Ward 4',
      lat: 28.6139,
      lng: 77.2090,
      ward: 'Ward 4'
    },
    citizen_id: 'citizen-101',
    citizen_name: 'Priya Sharma',
    citizen_email: 'priya.sharma@example.com',
    assigned_staff_id: 'staff-201',
    assigned_staff_name: 'Ramesh Verma',
    assigned_department: 'Public Works Department (PWD)',
    upvotes: 42,
    images: ['https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800'],
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    target_resolution_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    timeline: [
      {
        id: 't-1',
        complaint_id: 'issue-1',
        status: 'reported',
        title: 'Complaint Registered',
        description: 'Citizen filed ticket via CivicFix mobile web.',
        performed_by_name: 'Priya Sharma',
        role: 'citizen',
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't-2',
        complaint_id: 'issue-1',
        status: 'assigned',
        title: 'Assigned to PWD Field Team',
        description: 'Assigned to Inspector Ramesh Verma (Ward 4 PWD Squad).',
        performed_by_name: 'Central Control Admin',
        role: 'admin',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't-3',
        complaint_id: 'issue-1',
        status: 'in_progress',
        title: 'Road Repair Work Commenced',
        description: 'Bitumen and asphalt filling crew dispatched on site.',
        performed_by_name: 'Ramesh Verma',
        role: 'staff',
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    comments: [
      {
        id: 'c-1',
        complaint_id: 'issue-1',
        user_id: 'staff-201',
        user_name: 'Ramesh Verma',
        user_role: 'staff',
        content: 'Patching work scheduled for night hours to minimize traffic diversion.',
        created_at: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
        is_internal: true
      }
    ]
  },
  {
    id: 'issue-2',
    ticket_number: 'CF-2026-0002',
    title: 'Overflowing public garbage bin and street litter',
    description: 'Municipal garbage dumpster has not been emptied for 4 days, causing foul odor and health risks.',
    category: 'Garbage and Cleanliness',
    status: 'assigned',
    priority: 'high',
    location: {
      address: 'Opposite Community Market, Sector 12, Ward 7',
      lat: 28.6219,
      lng: 77.2180,
      ward: 'Ward 7'
    },
    citizen_id: 'citizen-102',
    citizen_name: 'Amit Patel',
    citizen_email: 'amit.patel@example.com',
    assigned_staff_id: 'staff-202',
    assigned_staff_name: 'Sunita Rao',
    assigned_department: 'Solid Waste Management (SWM)',
    upvotes: 28,
    images: ['https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800'],
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
    target_resolution_date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
    timeline: [
      {
        id: 't-4',
        complaint_id: 'issue-2',
        status: 'reported',
        title: 'Complaint Registered',
        description: 'Citizen reported overflowing waste container.',
        performed_by_name: 'Amit Patel',
        role: 'citizen',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't-5',
        complaint_id: 'issue-2',
        status: 'assigned',
        title: 'Assigned to Sanitation Unit',
        description: 'Assigned to Sunita Rao, Sector 12 Sanitation Supervisor.',
        performed_by_name: 'SWM Dispatcher',
        role: 'admin',
        timestamp: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString()
      }
    ],
    comments: []
  },
  {
    id: 'issue-3',
    ticket_number: 'CF-2026-0003',
    title: 'Broken water pipeline leaking clean water continuously',
    description: 'High-pressure clean water supply pipeline ruptured on sidewalk, flooding the street and reducing neighborhood water pressure.',
    category: 'Water Supply',
    status: 'resolved',
    priority: 'urgent',
    location: {
      address: 'Outside Block C Apartments, Ward 2',
      lat: 28.6080,
      lng: 77.2140,
      ward: 'Ward 2'
    },
    citizen_id: 'citizen-103',
    citizen_name: 'Neha Kapoor',
    citizen_email: 'neha.kapoor@example.com',
    assigned_staff_id: 'staff-203',
    assigned_staff_name: 'Karan Singh',
    assigned_department: 'Water Supply & Sewerage Board',
    upvotes: 65,
    images: ['https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800'],
    resolution_evidence_url: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=800',
    resolution_notes: 'Replaced broken 4-inch PVC joint pipe and restored main pressure valves.',
    resolved_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    feedback_rating: 5,
    feedback_comment: 'Super fast response! Pipeline was repaired within 24 hours of reporting.',
    feedback_submitted_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    timeline: [
      {
        id: 't-6',
        complaint_id: 'issue-3',
        status: 'reported',
        title: 'Reported by Citizen',
        description: 'Pipeline rupture reported.',
        performed_by_name: 'Neha Kapoor',
        role: 'citizen',
        timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 't-7',
        complaint_id: 'issue-3',
        status: 'resolved',
        title: 'Issue Resolved',
        description: 'Water pipeline welded and tested with zero leakages.',
        performed_by_name: 'Karan Singh',
        role: 'staff',
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
      }
    ],
    comments: []
  }
];

export const staffMembers = [
  {
    id: 'staff-01',
    name: 'Vikram Patel',
    email: 'staff@civicfix.gov',
    phone: '+91 99887 76655',
    department: 'Public Works Department (PWD)',
    role: 'Senior Field Engineer',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
    activeTicketsCount: 3,
    resolvedTicketsCount: 74,
    status: 'On Field Duty'
  },
  {
    id: 'staff-201',
    name: 'Ramesh Verma',
    email: 'ramesh.verma@civicfix.gov',
    phone: '+91 98765 43210',
    department: 'Public Works Department (PWD)',
    role: 'Senior Road Inspector',
    avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
    activeTicketsCount: 4,
    resolvedTicketsCount: 89,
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
    activeTicketsCount: 2,
    resolvedTicketsCount: 142,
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
    activeTicketsCount: 1,
    resolvedTicketsCount: 110,
    status: 'Available'
  }
];

export const notifications = [
  {
    id: 'notif-1',
    user_id: 'citizen-101',
    title: 'Work In Progress',
    message: 'Your complaint CF-2026-0001 (Pothole on MG Road) status has been updated to In Progress.',
    complaint_id: 'issue-1',
    ticket_number: 'CF-2026-0001',
    read: false,
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    type: 'status_change'
  },
  {
    id: 'notif-2',
    user_id: 'citizen-103',
    title: 'Complaint Resolved 🎉',
    message: 'Your complaint CF-2026-0003 has been marked as Resolved. Please submit your feedback.',
    complaint_id: 'issue-3',
    ticket_number: 'CF-2026-0003',
    read: true,
    created_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    type: 'status_change'
  }
];

export let issuesStore = [...initialIssues];
export let notificationsStore = [...notifications];
