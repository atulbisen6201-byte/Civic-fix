/**
 * CivicFix Phase 2: Comprehensive Assignment & Staff Notification Test Suite
 * Validates:
 * 1. Admin assigns complaint to Staff A (Vikram Patel).
 * 2. Assignment persistence in database / store.
 * 3. Complaint appears in Staff A's portal.
 * 4. Staff A receives an assignment notification.
 * 5. Notification unread count updates correctly.
 * 6. Assignment and notification persist across simulated page refresh.
 * 7. Mark as read decrements unread count and persists.
 * 8. Staff B (Anil Kumar) isolation: cannot see Staff A's private assignment or notifications.
 * 9. Suspended staff cannot receive new assignments.
 * 10. Admin and Citizen workflows remain fully functional.
 */

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:5000/api';

const ADMIN_TOKEN = 'Bearer demo-admin-token';
const STAFF_A_TOKEN = 'Bearer demo-staff-token';        // Vikram Patel (staff-01)
const STAFF_B_TOKEN = 'Bearer demo-staff-sec-token';    // Anil Kumar (staff-02)
const CITIZEN_TOKEN = 'Bearer demo-citizen-token';      // Aarav Sharma (citizen-01)

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ [PASS] ${message}`);
    testsPassed++;
  } else {
    console.error(`❌ [FAIL] ${message}`);
    testsFailed++;
  }
}

async function runTests() {
  console.log('\n============================================================');
  console.log('🧪 CivicFix: Admin-to-Staff Assignment & Staff Notification Suite');
  console.log('============================================================\n');

  try {
    // -------------------------------------------------------------
    // Test 1: Citizen creates a new complaint
    // -------------------------------------------------------------
    console.log('--- Phase 1: Complaint Creation by Citizen ---');
    const createRes = await fetch(`${BASE_URL}/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: CITIZEN_TOKEN },
      body: JSON.stringify({
        title: 'Broken Water Main on MG Road',
        description: 'Clean drinking water is gushing onto the street causing a major flood.',
        category: 'Water Supply',
        priority: 'high',
        location: { address: 'MG Road, Bhopal', lat: 23.2599, lng: 77.4126, ward: 'Ward 12' }
      })
    });
    const createData = await createRes.json();
    assert(createRes.status === 201 && createData.success, 'Citizen successfully registers new complaint');
    const complaintId = createData.data.id;
    const ticketNumber = createData.data.ticket_number;
    console.log(`   Created complaint ID: ${complaintId}, Ticket: ${ticketNumber}`);

    // -------------------------------------------------------------
    // Test 2: Admin assigns complaint to Staff A (Vikram Patel)
    // -------------------------------------------------------------
    console.log('\n--- Phase 2: Admin Assignment to Staff A (Vikram Patel) ---');
    const assignRes = await fetch(`${BASE_URL}/issues/${complaintId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: ADMIN_TOKEN },
      body: JSON.stringify({
        staff_id: 'staff-01',
        staff_name: 'Vikram Patel',
        department: 'Public Works Department (PWD)',
        deadline_hours: 24,
        notes: 'Priority field dispatch for road inspection'
      })
    });
    const assignData = await assignRes.json();
    assert(assignRes.status === 200 && assignData.success, 'Admin successfully assigns complaint to Staff A');
    assert(assignData.data.assigned_staff_id === 'staff-01', 'Complaint record stores assigned_staff_id = "staff-01"');
    assert(assignData.data.assigned_staff_name === 'Vikram Patel', 'Complaint record stores assigned_staff_name = "Vikram Patel"');
    assert(assignData.data.status === 'assigned', 'Complaint status transitioned to "assigned"');

    // -------------------------------------------------------------
    // Test 3: Complaint appears in Staff A's portal
    // -------------------------------------------------------------
    console.log("\n--- Phase 3: Staff A Portal Visibility ---");
    const staffAGetRes = await fetch(`${BASE_URL}/issues?assigned_staff_id=staff-01`, {
      headers: { Authorization: STAFF_A_TOKEN }
    });
    const staffAGetData = await staffAGetRes.json();
    assert(staffAGetRes.status === 200, 'Staff A successfully fetches assigned complaints');
    const staffAIssue = staffAGetData.data.find(i => i.id === complaintId || i.ticket_number === ticketNumber);
    assert(Boolean(staffAIssue), 'Complaint appears in Staff A assigned ticket list');
    assert(staffAIssue && staffAIssue.assigned_staff_id === 'staff-01', 'Staff A issue has correct assigned_staff_id');

    // -------------------------------------------------------------
    // Test 4: Staff A receives an assignment notification
    // -------------------------------------------------------------
    console.log('\n--- Phase 4: Staff A Notification Verification ---');
    const staffANotifsRes = await fetch(`${BASE_URL}/notifications`, {
      headers: { Authorization: STAFF_A_TOKEN }
    });
    const staffANotifsData = await staffANotifsRes.json();
    assert(staffANotifsRes.status === 200, 'Staff A successfully fetches notifications');
    assert(staffANotifsData.unreadCount > 0, `Staff A has unread notifications (count: ${staffANotifsData.unreadCount})`);

    const staffANotif = staffANotifsData.data.find(
      n => n.user_id === 'staff-01' && (n.type === 'assignment' || n.title.includes('Dispatched') || n.title.includes('Assigned'))
    );
    assert(Boolean(staffANotif), 'Staff A received assignment notification');
    assert(staffANotif && staffANotif.user_id === 'staff-01', 'Notification user_id strictly matches Staff A id');
    assert(staffANotif && staffANotif.read === false, 'New assignment notification has read = false');

    // -------------------------------------------------------------
    // Test 5: Persistence across simulated page refresh
    // -------------------------------------------------------------
    console.log('\n--- Phase 5: Persistence Across Page Refresh / Re-fetch ---');
    const reloadIssuesRes = await fetch(`${BASE_URL}/issues?assigned_staff_id=staff-01`, {
      headers: { Authorization: STAFF_A_TOKEN }
    });
    const reloadIssuesData = await reloadIssuesRes.json();
    const persistedIssue = reloadIssuesData.data.find(i => i.id === complaintId);
    assert(Boolean(persistedIssue), 'Assigned complaint persists across subsequent fetches');

    const reloadNotifsRes = await fetch(`${BASE_URL}/notifications`, {
      headers: { Authorization: STAFF_A_TOKEN }
    });
    const reloadNotifsData = await reloadNotifsRes.json();
    const persistedNotif = reloadNotifsData.data.find(n => n.id === staffANotif?.id);
    assert(Boolean(persistedNotif), 'Staff notification persists across subsequent fetches');
    assert(persistedNotif && persistedNotif.read === false, 'Persisted notification maintains unread state');

    // -------------------------------------------------------------
    // Test 6: Mark notification as read & unread count decrement
    // -------------------------------------------------------------
    console.log('\n--- Phase 6: Mark Notification Read & Count Update ---');
    if (staffANotif) {
      const initialUnread = staffANotifsData.unreadCount;
      const readRes = await fetch(`${BASE_URL}/notifications/${staffANotif.id}/read`, {
        method: 'PATCH',
        headers: { Authorization: STAFF_A_TOKEN }
      });
      const readData = await readRes.json();
      assert(readRes.status === 200 && readData.data.read === true, 'Notification successfully marked as read');

      const afterReadRes = await fetch(`${BASE_URL}/notifications`, {
        headers: { Authorization: STAFF_A_TOKEN }
      });
      const afterReadData = await afterReadRes.json();
      assert(afterReadData.unreadCount === initialUnread - 1, `Unread count decremented correctly (${initialUnread} -> ${afterReadData.unreadCount})`);

      // Verify read status persists
      const rePersistedNotif = afterReadData.data.find(n => n.id === staffANotif.id);
      assert(rePersistedNotif && rePersistedNotif.read === true, 'Notification read state persists after re-fetch');
    }

    // -------------------------------------------------------------
    // Test 7: Staff B Isolation - Cannot see Staff A's private ticket or notifications
    // -------------------------------------------------------------
    console.log("\n--- Phase 7: Staff B (Anil Kumar) Isolation Verification ---");
    const staffBNotifsRes = await fetch(`${BASE_URL}/notifications`, {
      headers: { Authorization: STAFF_B_TOKEN }
    });
    const staffBNotifsData = await staffBNotifsRes.json();
    assert(staffBNotifsRes.status === 200, 'Staff B successfully authenticates and fetches notifications');

    const leakToStaffB = staffBNotifsData.data.find(n => n.user_id === 'staff-01' || (staffANotif && n.id === staffANotif.id));
    assert(!leakToStaffB, "Staff B CANNOT see Staff A's notifications (strict user isolation confirmed)");

    const staffBIssuesRes = await fetch(`${BASE_URL}/issues?assigned_staff_id=staff-02`, {
      headers: { Authorization: STAFF_B_TOKEN }
    });
    const staffBIssuesData = await staffBIssuesRes.json();
    const staffBHasStaffATicket = staffBIssuesData.data.find(i => i.id === complaintId);
    assert(!staffBHasStaffATicket, "Staff B queue CANNOT see Staff A's assigned complaint");

    // -------------------------------------------------------------
    // Test 8: Suspended Staff Protection
    // -------------------------------------------------------------
    console.log('\n--- Phase 8: Suspended Staff Protection ---');
    // First, suspend a staff member
    await fetch(`${BASE_URL}/staff/staff-201/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: ADMIN_TOKEN },
      body: JSON.stringify({ status: 'suspended' })
    });

    const suspendAssignRes = await fetch(`${BASE_URL}/issues/${complaintId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: ADMIN_TOKEN },
      body: JSON.stringify({
        staff_id: 'staff-201',
        staff_name: 'Ramesh Verma',
        department: 'Public Works Department (PWD)',
        deadline_hours: 24
      })
    });
    assert(suspendAssignRes.status === 400, 'Assigning complaint to suspended staff is strictly rejected (400 Bad Request)');
    const suspendData = await suspendAssignRes.json();
    assert(suspendData.message.toLowerCase().includes('suspended'), 'Error message clearly indicates officer is suspended');

    // -------------------------------------------------------------
    // Test 9: Citizen and Admin Workflows Intact
    // -------------------------------------------------------------
    console.log('\n--- Phase 9: Citizen and Admin Workflows Intact ---');
    const citizenIssuesRes = await fetch(`${BASE_URL}/issues?citizen_id=citizen-01`, {
      headers: { Authorization: CITIZEN_TOKEN }
    });
    const citizenIssuesData = await citizenIssuesRes.json();
    assert(citizenIssuesRes.status === 200, 'Citizen can view their own complaints');
    const citizenComplaint = citizenIssuesData.data.find(i => i.id === complaintId);
    assert(Boolean(citizenComplaint), 'Citizen sees their newly reported and assigned complaint');

    const citizenNotifsRes = await fetch(`${BASE_URL}/notifications`, {
      headers: { Authorization: CITIZEN_TOKEN }
    });
    const citizenNotifsData = await citizenNotifsRes.json();
    const citizenAssignmentNotif = citizenNotifsData.data.find(
      n => n.user_id === 'citizen-01' && (n.complaint_id === complaintId || n.ticket_number === ticketNumber)
    );
    assert(Boolean(citizenAssignmentNotif), 'Citizen received notification that their grievance was assigned to field staff');

    // -------------------------------------------------------------
    // Test 10: Summary
    // -------------------------------------------------------------
    console.log('\n============================================================');
    console.log(`TOTAL RESULTS: ${testsPassed} Passed, ${testsFailed} Failed`);
    console.log('============================================================\n');

    if (testsFailed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();

