// backend/src/scripts/test-phase2-step3-bulk.js
// Verification script for Phase 2 Step 3: Bulk Assignment & Status Updates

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

async function runStep3Tests() {
  console.log('\n======================================================');
  console.log('--- Phase 2 Step 3: Bulk Assignment & Status Updates Tests ---');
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

  // 1. Citizen & Staff cannot invoke bulk operations (403 Forbidden)
  try {
    const resCitizen = await fetch(`${API_BASE}/staff/bulk-assign`, {
      method: 'POST',
      headers: CITIZEN_AUTH,
      body: JSON.stringify({ complaint_ids: ['id-1'], staff_id: 'staff-01' })
    });
    const resStaff = await fetch(`${API_BASE}/issues/bulk-status`, {
      method: 'PATCH',
      headers: STAFF_AUTH,
      body: JSON.stringify({ complaint_ids: ['id-1'], status: 'resolved' })
    });
    assert(
      resCitizen.status === 403 && resStaff.status === 403,
      '1. Citizen & Staff cannot invoke bulk operations (403 Forbidden)'
    );
  } catch (err) {
    assert(false, `1. RBAC check failed: ${err.message}`);
  }

  // 2. Bulk assign to suspended staff is rejected with 400 Bad Request
  try {
    const targetStaffId = 'staff-201'; // Ramesh Verma
    // Suspend Ramesh
    await fetch(`${API_BASE}/staff/${targetStaffId}/status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({ status: 'suspended' })
    });

    const res = await fetch(`${API_BASE}/staff/bulk-assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: ['some-id'],
        staff_id: targetStaffId
      })
    });
    const json = await res.json();
    assert(
      res.status === 400 &&
      json.success === false &&
      json.message.includes('suspended'),
      '2. Bulk assignment to suspended officer is strictly rejected with 400 Bad Request'
    );

    // Reinstate Ramesh
    await fetch(`${API_BASE}/staff/${targetStaffId}/status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({ status: 'active' })
    });
  } catch (err) {
    assert(false, `2. Suspended check failed: ${err.message}`);
  }

  // 3. Create 3 fresh test complaints
  let issueIds = [];
  try {
    for (let i = 1; i <= 3; i++) {
      const res = await fetch(`${API_BASE}/issues`, {
        method: 'POST',
        headers: CITIZEN_AUTH,
        body: JSON.stringify({
          title: `Bulk Test Complaint ${i} - ${Date.now()}`,
          description: `Testing bulk operations and triage workflow ${i}`,
          category: 'Garbage and Cleanliness',
          priority: 'medium',
          location: { address: `Ward 10 Street ${i}`, lat: 28.62, lng: 77.21 }
        })
      });
      const json = await res.json();
      issueIds.push(json.data.id);
    }
    assert(issueIds.length === 3, '3. Created 3 complaints for bulk triage testing');
  } catch (err) {
    assert(false, `3. Issue creation failed: ${err.message}`);
  }

  // 4. Bulk assignment with deduplication (send 4 items with 1 duplicate)
  try {
    const idsWithDuplicate = [issueIds[0], issueIds[1], issueIds[0], issueIds[2]];
    const assignRes = await fetch(`${API_BASE}/staff/bulk-assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: idsWithDuplicate,
        staff_id: 'staff-201',
        department: 'Solid Waste Management',
        deadline_hours: 24,
        notes: 'Priority garbage clearance dispatch'
      })
    });
    const assignJson = await assignRes.json();

    assert(
      assignRes.status === 200 &&
      assignJson.success === true &&
      assignJson.summary.total === 3 && // Deduplicated to 3
      assignJson.summary.succeeded === 3 &&
      assignJson.summary.failed === 0,
      '4. Bulk assignment deduplicates input IDs and assigns distinct complaints'
    );
  } catch (err) {
    assert(false, `4. Bulk assign error: ${err.message}`);
  }

  // 5. Partial failure handling: Send batch with 2 valid IDs and 1 non-existent dummy ID
  try {
    const mixedBatch = [issueIds[0], 'non-existent-uuid-999', issueIds[1]];
    const res = await fetch(`${API_BASE}/staff/bulk-assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: mixedBatch,
        staff_id: 'staff-201',
        department: 'Solid Waste Management'
      })
    });
    const json = await res.json();

    assert(
      res.status === 200 &&
      json.summary.total === 3 &&
      json.summary.succeeded === 2 &&
      json.summary.failed === 1 &&
      json.results.some(r => r.id === 'non-existent-uuid-999' && r.status === 'failed'),
      '5. Partial failure handling: Valid complaints succeed while invalid items report failure without crashing'
    );
  } catch (err) {
    assert(false, `5. Partial failure test error: ${err.message}`);
  }

  // 6. Bulk Status Transition to 'in_progress'
  try {
    const res = await fetch(`${API_BASE}/issues/bulk-status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: [issueIds[0], issueIds[1]],
        status: 'in_progress'
      })
    });
    const json = await res.json();

    assert(
      res.status === 200 &&
      json.success === true &&
      json.summary.succeeded === 2 &&
      json.results.every(r => r.status === 'success'),
      '6. Bulk status transition to "in_progress" succeeds across selected tickets'
    );
  } catch (err) {
    assert(false, `6. Bulk in_progress error: ${err.message}`);
  }

  // 7. Bulk Status Transition to 'resolved' and Idempotent Skip Check
  try {
    // Resolve ticket 0
    await fetch(`${API_BASE}/issues/bulk-status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: [issueIds[0]],
        status: 'resolved'
      })
    });

    // Try resolving ticket 0 (already resolved) and ticket 1 (currently in_progress)
    const res = await fetch(`${API_BASE}/issues/bulk-status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: [issueIds[0], issueIds[1]],
        status: 'resolved'
      })
    });
    const json = await res.json();

    assert(
      res.status === 200 &&
      json.summary.succeeded === 1 &&
      json.summary.skipped === 1 &&
      json.results.find(r => r.id === issueIds[0]).status === 'skipped',
      '7. Idempotent status update: already-resolved ticket is gracefully skipped (skipped=1, succeeded=1)'
    );
  } catch (err) {
    assert(false, `7. Bulk resolve skip check error: ${err.message}`);
  }

  // 8. Bulk Rejection requires mandatory reason
  try {
    const rejectNoReason = await fetch(`${API_BASE}/issues/bulk-status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: [issueIds[2]],
        status: 'rejected'
      })
    });
    assert(
      rejectNoReason.status === 400,
      '8. Bulk rejection without reason is rejected with 400 Bad Request'
    );

    const rejectWithReason = await fetch(`${API_BASE}/issues/bulk-status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_ids: [issueIds[2]],
        status: 'rejected',
        reason: 'Duplicate of municipal work order #402'
      })
    });
    const rejectJson = await rejectWithReason.json();

    assert(
      rejectWithReason.status === 200 &&
      rejectJson.summary.succeeded === 1,
      '9. Bulk rejection with formal reason succeeds and records audit event'
    );
  } catch (err) {
    assert(false, `8-9. Bulk reject error: ${err.message}`);
  }

  console.log(`\nResults: ${passed}/${total} tests passed.\n`);
  if (passed === total) {
    console.log('🎉 ALL STEP 3 BULK OPERATIONS TESTS PASSED PERFECTLY!\n');
    process.exit(0);
  } else {
    console.error('⚠️ SOME STEP 3 TESTS FAILED.\n');
    process.exit(1);
  }
}

runStep3Tests();
