// backend/src/scripts/test-phase2-step1-staff.js
// Verification script for Phase 2 Step 1: Staff Invitation & Management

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

async function runStep1Tests() {
  console.log('\n======================================================');
  console.log('--- Phase 2 Step 1: Staff Invitation & Management Tests ---');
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

  // 1. Citizen cannot invite staff (403 Forbidden)
  try {
    const res = await fetch(`${API_BASE}/staff/invite`, {
      method: 'POST',
      headers: CITIZEN_AUTH,
      body: JSON.stringify({ email: 'unauth@civicfix.gov', full_name: 'Test', department: 'PWD' })
    });
    assert(res.status === 403, '1. Citizen request to /api/staff/invite is rejected with 403 Forbidden');
  } catch (err) {
    assert(false, `1. Citizen invite test failed with network error: ${err.message}`);
  }

  // 2. Staff cannot invite staff (403 Forbidden)
  try {
    const res = await fetch(`${API_BASE}/staff/invite`, {
      method: 'POST',
      headers: STAFF_AUTH,
      body: JSON.stringify({ email: 'unauth2@civicfix.gov', full_name: 'Test', department: 'PWD' })
    });
    assert(res.status === 403, '2. Field staff request to /api/staff/invite is rejected with 403 Forbidden');
  } catch (err) {
    assert(false, `2. Staff invite test failed with network error: ${err.message}`);
  }

  // 3. Admin can invite staff successfully
  let testInviteId = null;
  const testEmail = `inspector.${Date.now()}@civicfix.gov`;
  try {
    const res = await fetch(`${API_BASE}/staff/invite`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        email: testEmail,
        full_name: 'Inspector Rajesh Verma',
        department: 'Public Works Department (PWD)',
        role: 'staff'
      })
    });
    const json = await res.json();
    testInviteId = json.data?.id;

    assert(
      res.status === 201 &&
      json.success === true &&
      json.data.token_hash &&
      json.data.token_hash.length === 64 && // SHA-256 is 64 hex chars
      json.data.status === 'pending',
      '3. Admin can issue staff invitation with SHA-256 token hash and pending status'
    );
  } catch (err) {
    assert(false, `3. Admin invite failed with error: ${err.message}`);
  }

  // 4. Duplicate invitation is rejected with 409 Conflict
  try {
    const res = await fetch(`${API_BASE}/staff/invite`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        email: testEmail,
        full_name: 'Inspector Rajesh Verma Duplicate',
        department: 'Public Works Department (PWD)',
        role: 'staff'
      })
    });
    assert(res.status === 409, '4. Duplicate email invitation rejected with 409 Conflict');
  } catch (err) {
    assert(false, `4. Duplicate invite test error: ${err.message}`);
  }

  // 5. Admin can list invitations
  try {
    const res = await fetch(`${API_BASE}/staff/invitations`, {
      headers: ADMIN_AUTH
    });
    const json = await res.json();
    assert(
      res.status === 200 &&
      json.success === true &&
      Array.isArray(json.data) &&
      json.data.some(i => i.id === testInviteId),
      '5. Admin can list all issued staff invitations'
    );
  } catch (err) {
    assert(false, `5. List invitations failed: ${err.message}`);
  }

  // 6. Admin can resend invitation (resets 7-day token hash)
  try {
    const res = await fetch(`${API_BASE}/staff/invitations/${testInviteId}/resend`, {
      method: 'POST',
      headers: ADMIN_AUTH
    });
    const json = await res.json();
    assert(
      res.status === 200 &&
      json.success === true &&
      json.data.token_hash &&
      json.data.status === 'pending',
      '6. Admin can resend invitation, regenerating token hash and renewing expiry'
    );
  } catch (err) {
    assert(false, `6. Resend invitation failed: ${err.message}`);
  }

  // 7. Admin can revoke invitation
  try {
    const res = await fetch(`${API_BASE}/staff/invitations/${testInviteId}/revoke`, {
      method: 'PATCH',
      headers: ADMIN_AUTH
    });
    const json = await res.json();
    assert(
      res.status === 200 &&
      json.success === true &&
      json.data.status === 'revoked',
      '7. Admin can revoke pending staff invitation'
    );
  } catch (err) {
    assert(false, `7. Revoke invitation failed: ${err.message}`);
  }

  // 8. Admin can suspend staff member
  const targetStaffId = 'staff-01'; // Vikram Patel
  try {
    const res = await fetch(`${API_BASE}/staff/${targetStaffId}/status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({ status: 'suspended' })
    });
    const json = await res.json();
    assert(
      res.status === 200 &&
      json.success === true &&
      json.data.account_status === 'suspended' &&
      json.data.status === 'Suspended',
      '8. Admin can update officer account status to suspended'
    );
  } catch (err) {
    assert(false, `8. Suspend staff failed: ${err.message}`);
  }

  // 9. Assignment to suspended officer is strictly rejected with 400 Bad Request
  try {
    // Create or find an issue to assign
    const createRes = await fetch(`${API_BASE}/issues`, {
      method: 'POST',
      headers: CITIZEN_AUTH,
      body: JSON.stringify({
        title: 'Street Pothole For Suspension Test',
        description: 'Deep road crater requiring asphalt filling',
        category: 'Roads and Footpaths',
        priority: 'high',
        location: { address: 'Park Street, Ward 5', lat: 28.6139, lng: 77.2090 }
      })
    });
    const createJson = await createRes.json();
    const issueId = createJson.data.id;

    const assignRes = await fetch(`${API_BASE}/staff/assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_id: issueId,
        staff_id: targetStaffId,
        department: 'Public Works Department (PWD)'
      })
    });
    const assignJson = await assignRes.json();
    assert(
      assignRes.status === 400 &&
      assignJson.success === false &&
      assignJson.message.includes('suspended'),
      '9. Assignment of complaint to suspended officer is rejected with 400 Bad Request'
    );

    // 10. Reinstating officer to active restores assignment capability
    const reinstateRes = await fetch(`${API_BASE}/staff/${targetStaffId}/status`, {
      method: 'PATCH',
      headers: ADMIN_AUTH,
      body: JSON.stringify({ status: 'active' })
    });
    const reinstateJson = await reinstateRes.json();

    const secondAssignRes = await fetch(`${API_BASE}/staff/assign`, {
      method: 'POST',
      headers: ADMIN_AUTH,
      body: JSON.stringify({
        complaint_id: issueId,
        staff_id: targetStaffId,
        department: 'Public Works Department (PWD)',
        deadline_hours: 24
      })
    });
    const secondAssignJson = await secondAssignRes.json();

    assert(
      reinstateRes.status === 200 &&
      reinstateJson.data.account_status === 'active' &&
      secondAssignRes.status === 200 &&
      secondAssignJson.success === true &&
      secondAssignJson.data.assigned_staff_id === targetStaffId,
      '10. Reinstating officer to active restores ticket assignment successfully'
    );
  } catch (err) {
    assert(false, `9-10. Suspension assignment test error: ${err.message}`);
  }

  console.log(`\nResults: ${passed}/${total} tests passed.\n`);
  if (passed === total) {
    console.log('🎉 ALL STEP 1 TESTS PASSED PERFECTLY!\n');
    process.exit(0);
  } else {
    console.error('⚠️ SOME STEP 1 TESTS FAILED.\n');
    process.exit(1);
  }
}

runStep1Tests();
