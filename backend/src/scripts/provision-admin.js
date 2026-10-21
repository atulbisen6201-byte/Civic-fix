#!/usr/bin/env node

/**
 * CivicFix — Trusted Administrative Provisioning Utility
 * 
 * Used exclusively by system administrators to create or elevate
 * verified Municipal Admin and Staff accounts.
 * 
 * Usage:
 *   node src/scripts/provision-admin.js <email> <password> <name> <role: admin|staff> [department]
 * 
 * Examples:
 *   node src/scripts/provision-admin.js elena.admin@civicfix.gov "StrongAdminPass123!" "Elena Rostova" admin "Central Municipal Operations"
 *   node src/scripts/provision-admin.js vikram.field@civicfix.gov "StrongStaffPass123!" "Vikram Patel" staff "Public Works Department (PWD)"
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.SUPABASE_ANON_KEY;

const [, , email, password, name, role, ...deptParts] = process.argv;
const department = deptParts.join(' ') || (role === 'admin' ? 'Central Municipal Operations' : 'Public Works Department (PWD)');

if (!email || !password || !name || !role) {
  console.log(`
========================================================================
🛡️  CivicFix Trusted Administrative Account Provisioning Utility
========================================================================

Usage:
  node src/scripts/provision-admin.js <email> <password> <name> <role> [department]

Parameters:
  <email>        The municipal officer's official email address
  <password>     Strong password (min 8 chars, uppercase, lowercase, numbers)
  <name>         Full legal name
  <role>         Must be 'admin' or 'staff' (Citizens register via public web)
  [department]   Optional department name (defaults based on role)

Examples:
  node src/scripts/provision-admin.js elena.admin@civicfix.gov "AdminSecure123!" "Elena Rostova" admin "Central Municipal Operations"
  node src/scripts/provision-admin.js vikram.field@civicfix.gov "StaffSecure123!" "Vikram Patel" staff "Public Works Department (PWD)"
========================================================================
`);
  process.exit(1);
}

if (!['admin', 'staff'].includes(role.toLowerCase())) {
  console.error(`❌ Error: Role must be 'admin' or 'staff'. Citizens must register via public portal.`);
  process.exit(1);
}

if (password.length < 8) {
  console.error(`❌ Error: Password must be at least 8 characters long for municipal administrative clearance.`);
  process.exit(1);
}

if (!supabaseUrl) {
  console.error(`❌ Error: SUPABASE_URL is not set in backend/.env`);
  process.exit(1);
}

async function run() {
  console.log(`\n🛡️  Initiating provisioning for: ${email} (Role: ${role.toUpperCase()})...`);

  // Case 1: Service Role Key is available (Full automated provisioning via Supabase Admin API)
  if (serviceRoleKey && serviceRoleKey.trim()) {
    console.log(`🔑 Using SUPABASE_SERVICE_ROLE_KEY for administrative account creation...`);
    const adminClient = createClient(supabaseUrl, serviceRoleKey.trim(), {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    // 1. Create auth user with pre-confirmed email
    const { data: userData, error: userError } = await adminClient.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
      user_metadata: { name: name.trim() }
    });

    let userId = userData?.user?.id;

    if (userError) {
      if (userError.message.includes('already exists') || userError.message.includes('unique')) {
        console.log(`ℹ️  Auth user already exists in auth.users. Looking up existing record...`);
        const { data: listData, error: listError } = await adminClient.auth.admin.listUsers();
        const existing = listData?.users?.find(u => u.email?.toLowerCase() === email.trim().toLowerCase());
        if (!existing) {
          console.error(`❌ Failed to locate existing user: ${userError.message}`);
          process.exit(1);
        }
        userId = existing.id;
        // Update password
        await adminClient.auth.admin.updateUserById(userId, { password });
      } else {
        console.error(`❌ Failed to create auth user:`, userError.message);
        process.exit(1);
      }
    }

    console.log(`✅ Auth user established with UUID: ${userId}`);

    // 2. Upsert trusted profile with elevated role
    const { error: profileError } = await adminClient
      .from('profiles')
      .upsert({
        id: userId,
        email: email.trim().toLowerCase(),
        name: name.trim(),
        role: role.toLowerCase(),
        department,
        status: 'active',
        updated_at: new Date().toISOString()
      });

    if (profileError) {
      console.error(`❌ Failed to update profile record:`, profileError.message);
      process.exit(1);
    }

    console.log(`\n🎉 SUCCESS! Municipal account provisioned successfully!`);
    console.log(`-----------------------------------------------------`);
    console.log(`Email:      ${email}`);
    console.log(`Role:       ${role.toUpperCase()}`);
    console.log(`Name:       ${name}`);
    console.log(`Department: ${department}`);
    console.log(`Status:     ACTIVE`);
    console.log(`-----------------------------------------------------`);
    console.log(`The user can now sign in immediately at the CivicFix login portal.`);
    process.exit(0);
  }

  // Case 2: Service Role Key is not configured in backend/.env
  // Print exact SQL instructions for database administrator
  console.log(`
⚠️  SUPABASE_SERVICE_ROLE_KEY is not configured in backend/.env.

To securely provision this account directly in your Supabase Project:

1. Open your Supabase Dashboard -> Project Settings -> API.
   Copy your 'service_role' secret and add it to backend/.env:
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
   Then re-run this script!

OR

2. Have the user register via the portal as a citizen first, then run this
   SQL query in the Supabase Dashboard SQL Editor to elevate their clearance:

   -- Promote ${email} to ${role.toUpperCase()}:
   UPDATE public.profiles
   SET 
     role = '${role.toLowerCase()}',
     department = '${department}',
     status = 'active'
   WHERE email = '${email.trim().toLowerCase()}';
`);
}

run().catch(err => {
  console.error('Unexpected provisioning error:', err);
  process.exit(1);
});
