async function runTests() {
  const baseUrl = process.env.TEST_API_URL || 'http://localhost:5000/api';

  console.log(`\n============================================================`);
  console.log(`🧪 Running CivicFix RBAC & Authentication Security Test Suite`);
  console.log(`============================================================\n`);

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ FAIL: ${name} -> ${err.message}`);
      failed++;
    }
  }

  // 1. Health endpoint remains public
  await test('Public Health endpoint responds with 200 without token', async () => {
    const res = await fetch(`${baseUrl}/health`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
  });

  // 2. Issue creation blocked without token
  await test('POST /api/issues blocks unauthenticated requests (401)', async () => {
    const res = await fetch(`${baseUrl}/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Test issue', description: 'Test description', category: 'Roads', location: 'Ward 1' })
    });
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
    const body = await res.json();
    if (!body.message.includes('Authorization header')) throw new Error(`Unexpected message: ${body.message}`);
  });

  // 3. Status update blocked without token
  await test('PATCH /api/issues/:id/status blocks unauthenticated requests (401)', async () => {
    const res = await fetch(`${baseUrl}/issues/issue-1/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'resolved' })
    });
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
  });

  // 4. Staff assignment blocked without token
  await test('POST /api/staff/assign blocks unauthenticated requests (401)', async () => {
    const res = await fetch(`${baseUrl}/staff/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ complaint_id: 'issue-1', staff_id: 'staff-201' })
    });
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
  });

  // 5. Staff listing blocked without token
  await test('GET /api/staff blocks unauthenticated requests (401)', async () => {
    const res = await fetch(`${baseUrl}/staff`);
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
  });

  // 6. Notifications blocked without token
  await test('GET /api/notifications blocks unauthenticated requests (401)', async () => {
    const res = await fetch(`${baseUrl}/notifications`);
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
  });

  // 7. Internal dashboard stats blocked without token
  await test('GET /api/stats/dashboard blocks unauthenticated requests (401)', async () => {
    const res = await fetch(`${baseUrl}/stats/dashboard`);
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
  });

  // 8. Spoofing attempt with X-Demo-Role header
  await test('Privilege Escalation: X-Demo-Role header spoofing is rejected (401)', async () => {
    const res = await fetch(`${baseUrl}/staff/assign`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-Demo-Role': 'admin' // Attempted backdoor escalation!
      },
      body: JSON.stringify({ complaint_id: 'issue-1', staff_id: 'staff-201' })
    });
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}. Backdoor may still be open!`);
  });

  // 9. Invalid/tampered Bearer token
  await test('Tampered/Forged JWT Bearer token is rejected (401)', async () => {
    const res = await fetch(`${baseUrl}/issues`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature'
      },
      body: JSON.stringify({ title: 'Test issue' })
    });
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
  });

  // 10. Public Feed & City Incidents Map accessible without login
  await test('Public Feed & City Issues endpoint GET /api/issues is accessible without authentication (200)', async () => {
    const res = await fetch(`${baseUrl}/issues`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const body = await res.json();
    if (!body.success || !Array.isArray(body.data)) throw new Error('Expected successful array response');
  });

  // 11. Internal notes leak prevention: sanitized from public/unauthenticated requests
  await test('Internal staff notes are NEVER exposed in public grievance details (Sanitized)', async () => {
    let listRes = await fetch(`${baseUrl}/issues`);
    let listBody = await listRes.json();
    let targetId = listBody.data?.[0]?.id;

    if (!targetId) {
      // In clean database mode, create a test issue using development demo token
      const createRes = await fetch(`${baseUrl}/issues`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer demo-citizen-token'
        },
        body: JSON.stringify({
          title: 'Sanitization Verification Test Grievance',
          description: 'Testing sanitization of internal notes and comments',
          category: 'Roads and Footpaths',
          location: 'Ward 1'
        })
      });
      const created = await createRes.json();
      targetId = created.data?.id;
    }

    if (targetId) {
      const res = await fetch(`${baseUrl}/issues/${targetId}`);
      if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
      const body = await res.json();
      const issue = body.data;
      if (issue.comments && issue.comments.some(c => c.is_internal)) {
        throw new Error('SECURITY VIOLATION: Internal staff comments leaked to public unauthenticated viewer!');
      }
      if (issue.timeline && issue.timeline.some(t => t.is_internal || t.title?.toLowerCase().includes('internal note'))) {
        throw new Error('SECURITY VIOLATION: Internal timeline events leaked to public unauthenticated viewer!');
      }
    }
  });


  console.log(`\n============================================================`);
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log(`============================================================\n`);

  if (failed > 0) process.exit(1);
  process.exit(0);
}

runTests().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
