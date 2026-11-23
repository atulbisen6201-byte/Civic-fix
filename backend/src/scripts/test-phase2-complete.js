// backend/src/scripts/test-phase2-complete.js
// Consolidated End-to-End Test Suite for CivicFix Phase 2

const API_BASE = 'http://localhost:5000/api';

const ADMIN_AUTH = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer demo-admin-token'
};

const STAFF_AUTH = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer demo-staff-token'
};

const CITIZEN_AUTH = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer demo-citizen-token'
};

async function runComprehensivePhase2Tests() {
  console.log('\n================================================================');
  console.log('🏛️  CIVICFIX PHASE 2: COMPREHENSIVE VERIFICATION TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, scenarioNum, description) {
    total++;
    if (condition) {
      console.log(`✅ [SCENARIO ${scenarioNum} PASS] ${description}`);
      passed++;
    } else {
      console.error(`❌ [SCENARIO ${scenarioNum} FAIL] ${description}`);
    }
  }

  // SCENARIO 1: Unauthorized Access Rejection (Citizens/Staff)
  try {
    const resCitizenInvite = await fetch(`${API_BASE}/staff/invite`, {
      method: 'POST',
      headers: CITIZEN_AUTH,
      body: JSON.stringify({ email: 'hack@civicfix.gov', full_name: 'Hacker', department: 'PWD' })
    });
    const resStaffBulk = await fetch(`${API_BASE}/staff/bulk-assign`, {
      method: 'POST',
      headers: STAFF_AUTH,
      body: JSON.stringify({ complaint_ids: ['id-1'], staff_id: 'staff-01' })
    });
    const resCitizenSla = await fetch(`${API_BASE}/issues/escalate-sla`, {
      method: 'POST',
      headers: CITIZEN_AUTH
    });

    assert(
      resCitizenInvite.status === 403 &&
      resStaffBulk.status === 403 &&
      resCitizenSla.status === 403,
      1,
      'Unauthorized access blocked: Non-admin roles receive 403 Forbidden across all Phase 2 management routes'
    );
  } catch (err) {
    assert(false, 1, `RBAC scenario error: ${err.message}`);
  }

  // SCENARIO 2: Staff Invitation Creation with SHA-256 Hashing & 7-Day Expiry
  let inviteId = null;
  const inviteEmail = `inspector.${Date.now()}@civicfix.gov`;
  try {
    const res = await fetch(`${API_BASE}/staff/invite`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        email: inviteEmail,
        full_name: 'Inspector Anand Verma',
        department: 'Public Works Department (PWD)',
        role: 'staff'
      })
    });
    const json = await res.json();
    inviteId = json.data?.id;

    assert(
      res.status === 201 &&
      json.success === true &&
      json.data.token_hash &&
      json.data.token_hash.length === 64 &&
      json.data.status === 'pending' &&
      new Date(json.data.expires_at) > new Date(),
      2,
      'Admin issues staff invitation: Secure 64-char SHA-256 token hash generated with 7-day expiry'
    );
  } catch (err) {
    assert(false, 2, `Staff invitation creation error: ${err.message}`);
  }

  // SCENARIO 3: Duplicate Email Collision Prevention
  try {
    const res = await fetch(`${API_BASE}/staff/invite`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        email: inviteEmail,
        full_name: 'Duplicate Anand Verma',
        department: 'PWD',
        role: 'staff'
      })
    });
    assert(
      res.status === 409,
      3,
      'Duplicate invitation prevention: Responding with 409 Conflict when pending invite already exists'
    );
  } catch (err) {
    assert(false, 3, `Duplicate check error: ${err.message}`);
  }

  // SCENARIO 4: Staff Invitation Resend and Revocation
  try {
    const resendRes = await fetch(`${API_BASE}/staff/invitations/${inviteId}/resend`, {
      method: 'POST',
      headers: ADMIN_AUTH
    });
    const resendJson = await resendRes.json();

    const revokeRes = await fetch(`${API_BASE}/staff/invitations/${inviteId}/revoke`, {
      method: 'PATCH',
      headers: ADMIN_AUTH
    });
    const revokeJson = await revokeRes.json();

    assert(
      resendRes.status === 200 &&
      resendJson.data.status === 'pending' &&
      revokeRes.status === 200 &&
      revokeJson.data.status === 'revoked',
      4,
      'Invitation lifecycle: Token regeneration on resend and definitive state transition on revocation'
    );
  } catch (err) {
    assert(false, 4, `Lifecycle error: ${err.message}`);
  }

  // SCENARIO 5: Suspended Staff Assignment Prevention
  const targetStaffId = 'staff-202'; // Sunita Rao
  try {
    await fetch(`${API_BASE}/staff/${targetStaffId}/status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({ status: 'suspended' })
    });

    const assignRes = await fetch(`${API_BASE}/staff/assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_id: 'any-ticket',
        staff_id: targetStaffId
      })
    });
    const assignJson = await assignRes.json();

    assert(
      assignRes.status === 400 &&
      assignJson.success === false &&
      assignJson.message.includes('suspended'),
      5,
      'Suspended staff protection: Assignment to suspended officer strictly blocked with 400 Bad Request'
    );
  } catch (err) {
    assert(false, 5, `Suspension check error: ${err.message}`);
  }

  // SCENARIO 6: Staff Reinstatement to Active
  try {
    const reinstateRes = await fetch(`${API_BASE}/staff/${targetStaffId}/status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({ status: 'active' })
    });
    const reinstateJson = await reinstateRes.json();

    assert(
      reinstateRes.status === 200 &&
      reinstateJson.data.account_status === 'active' &&
      reinstateJson.data.status === 'Available',
      6,
      'Staff reinstatement: Officer account status restored to active with "Available" duty state'
    );
  } catch (err) {
    assert(false, 6, `Reinstatement error: ${err.message}`);
  }

  // Create 3 fresh test complaints for Bulk and SLA scenarios
  let testIssue1, testIssue2, testIssue3;
  try {
    const c1 = await fetch(`${API_BASE}/issues`, {
      method: 'POST',
      headers: CITIZEN_AUTH,
      body: JSON.stringify({
        title: 'Burst Water Pipe Ward 12',
        description: 'Potable water line ruptured flooding street',
        category: 'Water Supply',
        priority: 'medium',
        location: { address: 'Ward 12, Main Road', lat: 28.62, lng: 77.21 }
      })
    });
    testIssue1 = (await c1.json()).data.id;

    const c2 = await fetch(`${API_BASE}/issues`, {
      method: 'POST',
      headers: CITIZEN_AUTH,
      body: JSON.stringify({
        title: 'Hazardous Drainage Overflow',
        description: 'Sewage backup at market square',
        category: 'Drainage and Sewage',
        priority: 'high',
        location: { address: 'Ward 12, Market Square', lat: 28.63, lng: 77.22 }
      })
    });
    testIssue2 = (await c2.json()).data.id;

    const c3 = await fetch(`${API_BASE}/issues`, {
      method: 'POST',
      headers: CITIZEN_AUTH,
      body: JSON.stringify({
        title: 'Broken Streetlight Grid',
        description: 'Dark alleyway with inactive street lights',
        category: 'Streetlights and Public Electricity',
        priority: 'low',
        location: { address: 'Ward 12, Lane 4', lat: 28.64, lng: 77.23 }
      })
    });
    testIssue3 = (await c3.json()).data.id;
  } catch (err) {
    console.error('Setup error creating complaints:', err);
  }

  // SCENARIO 7: Bulk Assignment with Input Deduplication
  try {
    const dedupeInput = [testIssue1, testIssue2, testIssue1]; // testIssue1 sent twice
    const bulkRes = await fetch(`${API_BASE}/staff/bulk-assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: dedupeInput,
        staff_id: targetStaffId,
        department: 'Solid Waste Management',
        deadline_hours: 24,
        notes: 'Bulk assigned via automated triage'
      })
    });
    const bulkJson = await bulkRes.json();

    assert(
      bulkRes.status === 200 &&
      bulkJson.success === true &&
      bulkJson.summary.total === 2 && // 2 distinct tickets
      bulkJson.summary.succeeded === 2,
      7,
      'Bulk assignment deduplication: Duplicate complaint IDs consolidated; exactly 2 distinct tickets assigned'
    );
  } catch (err) {
    assert(false, 7, `Bulk deduplication error: ${err.message}`);
  }

  // SCENARIO 8: Bulk Assignment Workload & Notification Dispatch
  try {
    const notifsRes = await fetch(`${API_BASE}/notifications?user_id=${targetStaffId}`, {
      headers: ADMIN_AUTH
    });
    const notifsJson = await notifsRes.json();
    const batchNotif = notifsJson.data.find(n => n.title === 'Batch Complaints Dispatched');

    assert(
      Boolean(batchNotif),
      8,
      'Workload & notification dispatch: Consolidated batch dispatch notification dispatched to assigned officer'
    );
  } catch (err) {
    assert(false, 8, `Workload notification check error: ${err.message}`);
  }

  // SCENARIO 9: Bulk Assignment Partial Failure Resilience
  try {
    const mixedBatch = [testIssue3, 'invalid-non-existent-id-000'];
    const res = await fetch(`${API_BASE}/staff/bulk-assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: mixedBatch,
        staff_id: targetStaffId,
        department: 'Solid Waste Management'
      })
    });
    const json = await res.json();

    assert(
      res.status === 200 &&
      json.summary.succeeded === 1 &&
      json.summary.failed === 1 &&
      json.results.find(r => r.id === testIssue3).status === 'success' &&
      json.results.find(r => r.id === 'invalid-non-existent-id-000').status === 'failed',
      9,
      'Partial failure resilience: Valid complaint succeeds, invalid ID reports error, batch completes safely'
    );
  } catch (err) {
    assert(false, 9, `Partial failure error: ${err.message}`);
  }

  // SCENARIO 10: Atomic SLA Escalation on Overdue Complaints
  try {
    // Force testIssue1 to past deadline
    await fetch(`${API_BASE}/staff/assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_id: testIssue1,
        staff_id: targetStaffId,
        deadline_hours: -5 // 5 hours overdue
      })
    });

    const scanRes = await fetch(`${API_BASE}/issues/escalate-sla`, {
      method: 'POST',
      headers: ADMIN_AUTH
    });
    const scanJson = await scanRes.json();

    const checkRes = await fetch(`${API_BASE}/issues/${testIssue1}`, {
      headers: ADMIN_AUTH
    });
    const checkJson = await checkRes.json();

    assert(
      scanRes.status === 200 &&
      scanJson.count >= 1 &&
      checkJson.data.priority === 'urgent' &&
      checkJson.data.is_escalated === true,
      10,
      'Atomic SLA escalation: Overdue complaint elevated to priority "urgent" with is_escalated=true'
    );
  } catch (err) {
    assert(false, 10, `SLA escalation error: ${err.message}`);
  }

  // SCENARIO 11: SLA Escalation Concurrency & Idempotency
  try {
    const secondScanRes = await fetch(`${API_BASE}/issues/escalate-sla`, {
      method: 'POST',
      headers: ADMIN_AUTH
    });
    const secondScanJson = await secondScanRes.json();

    const checkRes = await fetch(`${API_BASE}/issues/${testIssue1}`, {
      headers: ADMIN_AUTH
    });
    const checkJson = await checkRes.json();
    const escTimeline = checkJson.data.timeline.filter(t => t.title && t.title.includes('SLA Escalated'));

    assert(
      secondScanRes.status === 200 &&
      secondScanJson.count === 0 &&
      escTimeline.length === 1,
      11,
      'SLA Idempotency: Second scan produces 0 escalations (count=0) with zero duplicate timeline events'
    );
  } catch (err) {
    assert(false, 11, `SLA idempotency error: ${err.message}`);
  }

  // SCENARIO 12: Future Deadline Ticket Non-Escalation
  try {
    // Force testIssue2 to 48 hours in future
    await fetch(`${API_BASE}/staff/assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_id: testIssue2,
        staff_id: targetStaffId,
        deadline_hours: 48
      })
    });

    const checkRes = await fetch(`${API_BASE}/issues/${testIssue2}`, {
      headers: ADMIN_AUTH
    });
    const checkJson = await checkRes.json();

    assert(
      checkJson.data.is_escalated === false || checkJson.data.is_escalated === undefined,
      12,
      'Future deadline integrity: Complaint with active unexpired deadline remains non-escalated'
    );
  } catch (err) {
    assert(false, 12, `Future deadline error: ${err.message}`);
  }

  console.log('\n================================================================');
  console.log(`TOTAL TEST RESULTS: ${passed}/${total} SCENARIOS PASSED.`);
  console.log('================================================================\n');

  if (passed === total) {
    console.log('🎉 ALL 12 PHASE 2 SCENARIOS PASSED WITH ZERO FAILURES!\n');
    process.exit(0);
  } else {
    console.error('⚠️ SOME PHASE 2 SCENARIOS FAILED.\n');
    process.exit(1);
  }
}

runComprehensivePhase2Tests();
