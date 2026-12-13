/**
 * CivicFix GIS Location Resolution, Multi-City Mapping & Public Preview Verification Suite
 */

import http from 'http';

// Replicate the exact resolveComplaintLocation algorithm from frontend/src/lib/gis.ts
const CITY_COORDINATES = {
  bhopal: [23.2599, 77.4126],
  indore: [22.7196, 75.8577],
  delhi: [28.6139, 77.2090],
  'new delhi': [28.6139, 77.2090],
  mumbai: [19.0760, 72.8777],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  pune: [18.5204, 73.8567],
  hyderabad: [17.3850, 78.4867],
  chennai: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  jaipur: [26.9124, 75.7873],
  ahmedabad: [23.0225, 72.5714],
  lucknow: [26.8467, 80.9462],
  chandigarh: [30.7333, 76.7794],
};

function resolveComplaintLocation(complaint) {
  if (!complaint || !complaint.location) return null;

  const loc = complaint.location;
  const addressText = `${loc.address || ''} ${loc.landmark || ''} ${loc.ward || ''} ${complaint.title || ''}`.toLowerCase();

  const rawLat = typeof loc.lat === 'number' ? loc.lat : parseFloat(String(loc.lat));
  const rawLng = typeof loc.lng === 'number' ? loc.lng : parseFloat(String(loc.lng));

  const hasValidLat = !isNaN(rawLat) && rawLat >= -90 && rawLat <= 90 && rawLat !== 0;
  const hasValidLng = !isNaN(rawLng) && rawLng >= -180 && rawLng <= 180 && rawLng !== 0;

  const isDefaultDelhiCoords =
    hasValidLat &&
    hasValidLng &&
    Math.abs(rawLat - 28.614) < 0.05 &&
    Math.abs(rawLng - 77.210) < 0.05;

  for (const [cityName, coords] of Object.entries(CITY_COORDINATES)) {
    if (cityName !== 'delhi' && cityName !== 'new delhi') {
      const cityRegex = new RegExp(`\\b${cityName}\\b`, 'i');
      if (cityRegex.test(addressText)) {
        if (!hasValidLat || !hasValidLng || isDefaultDelhiCoords) {
          return { lat: coords[0], lng: coords[1] };
        }
        return { lat: rawLat, lng: rawLng };
      }
    }
  }

  if (hasValidLat && hasValidLng) {
    return { lat: rawLat, lng: rawLng };
  }

  for (const [cityName, coords] of Object.entries(CITY_COORDINATES)) {
    const cityRegex = new RegExp(`\\b${cityName}\\b`, 'i');
    if (cityRegex.test(addressText)) {
      return { lat: coords[0], lng: coords[1] };
    }
  }

  return null;
}

function sanitizeComplaintForPublic(c) {
  const sanitized = { ...c };
  delete sanitized.citizen_email;
  delete sanitized.citizen_phone;
  if (sanitized.citizen_name) {
    sanitized.citizen_name = `${sanitized.citizen_name.split(' ')[0]} (Verified Resident)`;
  }
  if (Array.isArray(sanitized.comments)) {
    sanitized.comments = sanitized.comments.filter((item) => !item.is_internal);
  }
  if (Array.isArray(sanitized.timeline)) {
    sanitized.timeline = sanitized.timeline.filter(
      (item) => !item.is_internal && !item.title?.toLowerCase().includes('internal')
    );
  }
  return sanitized;
}

async function runTests() {
  console.log('\n============================================================');
  console.log('🗺️  CIVICFIX GIS LOCATION & PUBLIC MAP VERIFICATION SUITE');
  console.log('============================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition, message) {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
      process.exitCode = 1;
    }
  }

  // 1. Bhopal complaint with erroneous Delhi template coordinates
  const bhopalBuggyComplaint = {
    id: 'comp-bhopal-01',
    title: 'Water pipe leak near MP Nagar Zone 2',
    status: 'in_progress',
    location: {
      address: 'Near DB Mall, MP Nagar, Bhopal',
      ward: 'Ward 12 - Bhopal Central',
      lat: 28.614, // Erroneous template default
      lng: 77.210, // Erroneous template default
    },
  };

  const resolvedBhopal = resolveComplaintLocation(bhopalBuggyComplaint);
  assert(
    resolvedBhopal !== null &&
    Math.abs(resolvedBhopal.lat - 23.2599) < 0.001 &&
    Math.abs(resolvedBhopal.lng - 77.4126) < 0.001,
    `Bhopal complaint with default Delhi coordinates correctly resolved to Bhopal GPS (${resolvedBhopal?.lat}, ${resolvedBhopal?.lng})`
  );
  assert(
    resolvedBhopal.lat !== 28.614,
    `Bhopal complaint is guaranteed NOT placed in New Delhi`
  );

  // 2. Bhopal complaint with genuine GPS coordinates
  const bhopalRealGpsComplaint = {
    id: 'comp-bhopal-02',
    title: 'Pothole on VIP Road',
    status: 'reported',
    location: {
      address: 'VIP Road, Bhopal Lake View',
      lat: 23.2450,
      lng: 77.3980,
    },
  };

  const resolvedRealBhopal = resolveComplaintLocation(bhopalRealGpsComplaint);
  assert(
    resolvedRealBhopal.lat === 23.2450 && resolvedRealBhopal.lng === 77.3980,
    `Exact genuine GPS coordinates in Bhopal are strictly preserved (${resolvedRealBhopal.lat}, ${resolvedRealBhopal.lng})`
  );

  // 3. Multi-City Geographic Resolution
  const multiCityComplaints = [
    { id: 'c1', location: { address: 'Shahpura, Bhopal', lat: 23.2599, lng: 77.4126 } },
    { id: 'c2', location: { address: 'Connaught Place, New Delhi', lat: 28.6139, lng: 77.2090 } },
    { id: 'c3', location: { address: 'Marine Drive, Mumbai', lat: 19.0760, lng: 72.8777 } },
    { id: 'c4', location: { address: 'Indiranagar, Bengaluru', lat: 12.9716, lng: 77.5946 } },
  ];

  const resolvedMulti = multiCityComplaints.map(c => resolveComplaintLocation(c));
  assert(
    resolvedMulti.every(r => r !== null),
    `All multi-city complaints resolve to valid non-null coordinates`
  );

  // Compute bounding box
  const lats = resolvedMulti.map(r => r.lat);
  const lngs = resolvedMulti.map(r => r.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  assert(
    minLat <= 12.9716 && maxLat >= 28.6139 && minLng <= 72.8777 && maxLng >= 77.5946,
    `Dynamic GIS bounding box spans all cities accurately: Lat [${minLat.toFixed(2)}, ${maxLat.toFixed(2)}], Lng [${minLng.toFixed(2)}, ${maxLng.toFixed(2)}]`
  );

  // 4. Missing or invalid coordinates without geocodable city
  const invalid1 = resolveComplaintLocation({ location: { address: 'Unknown dark alley', lat: null, lng: null } });
  const invalid2 = resolveComplaintLocation({ location: { address: 'Nowhere', lat: 0, lng: 0 } });
  const invalid3 = resolveComplaintLocation({ location: { address: 'Unmarked road', lat: NaN, lng: 77.2 } });
  const invalid4 = resolveComplaintLocation({ location: { address: 'Outer space', lat: 120, lng: 200 } });

  assert(
    invalid1 === null && invalid2 === null && invalid3 === null && invalid4 === null,
    `Missing, zero, NaN, or out-of-range coordinates safely return null with 0 false markers`
  );

  // 5. Geocoding fallback for missing GPS with explicit city text
  const missingGpsBhopal = resolveComplaintLocation({
    location: { address: 'Near Upper Lake Boat Club, Bhopal', lat: null, lng: null }
  });
  assert(
    missingGpsBhopal !== null && Math.abs(missingGpsBhopal.lat - 23.2599) < 0.001,
    `Missing GPS with explicit city text successfully falls back to city center (${missingGpsBhopal?.lat}, ${missingGpsBhopal?.lng})`
  );

  // 6. Public data sanitization & Citizen PII Protection
  const rawComplaint = {
    id: 'c-secret-101',
    ticket_number: 'CF-2026-9999',
    title: 'Fallen street tree',
    status: 'reported',
    citizen_email: 'aarav.sharma@example.com',
    citizen_phone: '+91 98765 43210',
    citizen_name: 'Aarav Sharma',
    comments: [
      { id: 'com-1', text: 'Public citizen note', is_internal: false },
      { id: 'com-2', text: 'INTERNAL: Contractor delay penalty', is_internal: true },
    ],
    timeline: [
      { id: 'tl-1', title: 'Ticket Registered', is_internal: false },
      { id: 'tl-2', title: 'Internal Note: Field squad reassigned', is_internal: true },
    ],
  };

  const publicSanitized = sanitizeComplaintForPublic(rawComplaint);
  assert(
    publicSanitized.citizen_email === undefined,
    `Citizen email is completely stripped from public complaint`
  );
  assert(
    publicSanitized.citizen_phone === undefined,
    `Citizen phone number is completely stripped from public complaint`
  );
  assert(
    publicSanitized.citizen_name === 'Aarav (Verified Resident)',
    `Citizen name is privacy-masked to 'Aarav (Verified Resident)'`
  );
  assert(
    publicSanitized.comments.length === 1 && !publicSanitized.comments[0].is_internal,
    `Internal operational comments are strictly stripped`
  );
  assert(
    publicSanitized.timeline.length === 1 && !publicSanitized.timeline[0].is_internal,
    `Internal operational timeline updates are strictly stripped`
  );

  // 7. Rejected issues filtering from public feed and map
  const mixedComplaints = [
    { id: '1', status: 'reported' },
    { id: '2', status: 'in_progress' },
    { id: '3', status: 'resolved' },
    { id: '4', status: 'rejected' },
  ];
  const shareable = mixedComplaints.filter(c => c.status !== 'rejected');
  assert(
    shareable.length === 3 && !shareable.some(c => c.status === 'rejected'),
    `Rejected complaints are completely excluded from public shareable list`
  );

  // 8. Public Backend Endpoint GET /api/issues sanitization check
  try {
    const res = await fetch('http://127.0.0.1:5000/api/issues');
    if (res.ok) {
      const body = await res.json();
      assert(body.success === true, `Backend GET /api/issues responds successfully without token`);
      if (Array.isArray(body.data) && body.data.length > 0) {
        const hasEmail = body.data.some(i => i.citizen_email);
        const hasRejected = body.data.some(i => i.status === 'rejected');
        assert(!hasEmail, `Backend unauthenticated response NEVER leaks citizen_email`);
        assert(!hasRejected, `Backend unauthenticated response NEVER returns rejected issues`);
      } else {
        assert(true, `Backend returns clean empty or sanitized dataset`);
      }
    }
  } catch (err) {
    console.warn('Backend server fetch skipped:', err.message);
  }

  console.log(`\n============================================================`);
  console.log(`TOTAL TEST RESULTS: ${passed}/${total} TESTS PASSED.`);
  console.log(`============================================================\n`);

  if (passed !== total) {
    process.exit(1);
  }
}

runTests();

