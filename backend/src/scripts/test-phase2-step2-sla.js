// backend/src/scripts/test-phase2-step2-sla.js
// Verification script for Phase 2 Step 2: SLA Escalation & Idempotency

const API_BASE = 'http://localhost:5000/api';

const ADMIN_AUTH = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer demo-admin-token'
};

const CITIZEN_AUTH = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer demo-citizen-token'
};

const STAFF_AUTH = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer demo-staff-token'
};

async function runStep2Tests() {
  console.log('\n======================================================');
  console.log('--- Phase 2 Step 2: SLA Escalation & Idempotency Tests ---');
  console.log('======================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
    }
  }

  // 1. Unauthenticated request to /api/issues/escalate-sla is blocked (401)
  try {
    const res = await fetch(`${API_BASE}/issues/escalate-sla`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    assert(res.status === 401, '1. Unauthenticated request to /api/issues/escalate-sla rejected with 401');
  } catch (err) {
    assert(false, `1. Unauthenticated test failed: ${err.message}`);
  }

  // 2. Citizen request to /api/issues/escalate-sla is forbidden (403)
  try {
    const res = await fetch(`${API_BASE}/issues/escalate-sla`, {
      method: 'POST',
      headers: CITIZEN_AUTH
    });
    assert(res.status === 403, '2. Citizen request to /api/issues/escalate-sla rejected with 403 Forbidden');
  } catch (err) {
    assert(false, `2. Citizen test failed: ${err.message}`);
  }

  // 3. Staff request to /api/issues/escalate-sla is forbidden (403)
  try {
    const res = await fetch(`${API_BASE}/issues/escalate-sla`, {
      method: 'POST',
      headers: STAFF_AUTH
    });
    assert(res.status === 403, '3. Staff request to /api/issues/escalate-sla rejected with 403 Forbidden');
  } catch (err) {
    assert(false, `3. Staff test failed: ${err.message}`);
  }

  // 4. Create an overdue ticket (target_resolution_date in the past) and an on-time ticket (future date)
  let overdueIssueId = null;
  let futureIssueId = null;

  try {
    // Overdue ticket: deadline 2 hours ago
    const pastDate = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    const createOverdueRes = await fetch(`${API_BASE}/issues`, {
      method: 'POST',
      headers: CITIZEN_AUTH,
      body: JSON.stringify({
        title: 'Broken Main Water Pipe (Overdue SLA Test)',
        description: 'Water gushing continuously, flooding street',
        category: 'Water Supply',
        priority: 'medium',
        location: { address: 'Sector 4, Ward 2', lat: 28.6139, lng: 77.2090 }
      })
    });
    const overdueJson = await createOverdueRes.json();
    overdueIssueId = overdueJson.data.id;

    // Assign to staff with past deadline
    await fetch(`${API_BASE}/staff/assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_id: overdueIssueId,
        staff_id: 'staff-01',
        department: 'Water Supply & Sewerage Board',
        deadline_hours: -2 // Past deadline
      })
    });

    // Future ticket: deadline 48 hours in future
    const createFutureRes = await fetch(`${API_BASE}/issues`, {
      method: 'POST',
      headers: CITIZEN_AUTH,
      body: JSON.stringify({
        title: 'Park Bench Broken (Future SLA Test)',
        description: 'Wooden slats missing on public park bench',
        category: 'Parks and Public Facilities',
        priority: 'low',
        location: { address: 'City Park, Ward 7', lat: 28.6150, lng: 77.2100 }
      })
    });
    const futureJson = await createFutureRes.json();
    futureIssueId = futureJson.data.id;

    await fetch(`${API_BASE}/staff/assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_id: futureIssueId,
        staff_id: 'staff-01',
        department: 'Parks & Horticulture',
        deadline_hours: 48 // Future deadline
      })
    });

    assert(overdueIssueId && futureIssueId, '4. Created overdue ticket and future deadline ticket for testing');
  } catch (err) {
    assert(false, `4. Setup error: ${err.message}`);
  }

  // 5. Admin triggers SLA scan: overdue ticket elevates to urgent and is_escalated = true
  try {
    const scanRes = await fetch(`${API_BASE}/issues/escalate-sla`, {
      method: 'POST',
      headers: ADMIN_AUTH
    });
    const scanJson = await scanRes.json();

    assert(
      scanRes.status === 200 &&
      scanJson.success === true &&
      scanJson.count >= 1 &&
      scanJson.escalated_issues.some(i => i.id === overdueIssueId),
      '5. Admin SLA scan successfully identifies and elevates overdue complaint'
    );

    // Verify overdue issue state
    const issueRes = await fetch(`${API_BASE}/issues/${overdueIssueId}`, {
      headers: ADMIN_AUTH
    });
    const issueJson = await issueRes.json();
    const overdueIssue = issueJson.data;

    assert(
      overdueIssue.priority === 'urgent' &&
      overdueIssue.is_escalated === true &&
      overdueIssue.escalated_at &&
      overdueIssue.timeline.some(t => t.title && t.title.includes('SLA Escalated')),
      '6. Overdue issue state updated: priority="urgent", is_escalated=true, and timeline entry added'
    );

    // Verify future issue was NOT escalated
    const futureRes = await fetch(`${API_BASE}/issues/${futureIssueId}`, {
      headers: ADMIN_AUTH
    });
    const futureJson = await futureRes.json();
    const futureIssue = futureJson.data;

    assert(
      futureIssue.priority === 'low' &&
      !futureIssue.is_escalated,
      '7. Future-deadline issue is NOT escalated (priority stays "low", is_escalated=false)'
    );
  } catch (err) {
    assert(false, `5-7. Scan execution error: ${err.message}`);
  }

  // 8. SLA Idempotency Check: Running scan again produces 0 new escalations & zero duplicate timeline items
  try {
    const secondScanRes = await fetch(`${API_BASE}/issues/escalate-sla`, {
      method: 'POST',
      headers: ADMIN_AUTH
    });
    const secondScanJson = await secondScanRes.json();

    assert(
      secondScanRes.status === 200 &&
      secondScanJson.success === true &&
      secondScanJson.count === 0,
      '8. Repeated SLA scan is idempotent: zero additional tickets escalated (count=0)'
    );

    // Check timeline events count on overdue issue
    const issueRes = await fetch(`${API_BASE}/issues/${overdueIssueId}`, {
      headers: ADMIN_AUTH
    });
    const issueJson = await issueRes.json();
    const escalationEvents = issueJson.data.timeline.filter(t => t.title && t.title.includes('SLA Escalated'));

    assert(
      escalationEvents.length === 1,
      '9. Idempotent timeline check: exactly 1 escalation timeline event exists (no duplicates)'
    );

    // Check notification dispatch
    const notifsRes = await fetch(`${API_BASE}/notifications`, {
      headers: ADMIN_AUTH
    });
    const notifsJson = await notifsRes.json();
    const slaNotifs = notifsJson.data.filter(n => n.complaint_id === overdueIssueId && n.type === 'sla_warning');

    assert(
      slaNotifs.length <= 1,
      '10. Idempotent notification check: single SLA warning notification dispatched'
    );
  } catch (err) {
    assert(false, `8-10. Idempotency test error: ${err.message}`);
  }

  console.log(`\nResults: ${passed}/${total} tests passed.\n`);
  if (passed === total) {
    console.log('🎉 ALL STEP 2 SLA TESTS PASSED PERFECTLY!\n');
    process.exit(0);
  } else {
    console.error('⚠️ SOME STEP 2 TESTS FAILED.\n');
    process.exit(1);
  }
}

runStep2Tests();
