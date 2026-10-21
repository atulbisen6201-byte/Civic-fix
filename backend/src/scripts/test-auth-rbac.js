import app from '../server.js';
import http from 'http';

async function runTests() {
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api`;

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

  server.close();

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
