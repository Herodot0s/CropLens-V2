/**
 * scripts/reset-admin.ts
 * Emergency Admin Credential Recovery Countermeasure (ADR-0021)
 *
 * Resets or provisions the predefined campus administrator account directly using
 * the Supabase Service Role key, bypassing user-facing SMTP email requirements.
 *
 * Usage:
 *   npx tsx scripts/reset-admin.ts [email] [new_password]
 * or:
 *   npm run reset-admin
 */

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Error: Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.");
  console.error("Please ensure .env.local or your environment has these variables set.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function resetAdmin() {
  const targetEmail = process.argv[2] || process.env.ADMIN_EMAIL || "admin@qcu.edu.ph";
  const newPassword = process.argv[3] || process.env.ADMIN_PASSWORD || "CropLens2026!Admin";

  console.log(`[CropLens Admin Recovery] Targeting administrator account: ${targetEmail}`);

  // 1. Check if user already exists
  const { data: usersData, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) {
    console.error("Failed to list users from Supabase Auth:", listError.message);
    process.exit(1);
  }

  const existingUser = usersData.users.find(
    (u) => u.email?.toLowerCase() === targetEmail.toLowerCase()
  );

  let userId: string;

  if (existingUser) {
    console.log(`Found existing user (ID: ${existingUser.id}). Resetting password...`);
    const { data: updateData, error: updateError } = await supabase.auth.admin.updateUserById(
      existingUser.id,
      {
        password: newPassword,
        email_confirm: true,
      }
    );
    if (updateError) {
      console.error("Failed to update admin password:", updateError.message);
      process.exit(1);
    }
    userId = updateData.user.id;
    console.log("Admin password successfully updated in Supabase Auth.");
  } else {
    console.log("Admin account not found. Provisioning predefined administrator...");
    const { data: createData, error: createError } = await supabase.auth.admin.createUser({
      email: targetEmail,
      password: newPassword,
      email_confirm: true,
      user_metadata: {
        full_name: "QCU Campus Administrator",
      },
    });
    if (createError) {
      console.error("Failed to create admin account:", createError.message);
      process.exit(1);
    }
    userId = createData.user.id;
    console.log("Admin account successfully created in Supabase Auth.");
  }

  // 2. Guarantee role = 'admin' in profiles table
  const { error: profileError } = await supabase.from("profiles").upsert({
    id: userId,
    email: targetEmail,
    full_name: "QCU Campus Administrator",
    role: "admin",
    updated_at: new Date().toISOString(),
  });

  if (profileError) {
    console.warn("Warning: Could not upsert profile directly via PostgREST:", profileError.message);
  } else {
    console.log("Verified 'admin' role in public.profiles table.");
  }

  console.log("\n=======================================================");
  console.log("✅ Admin Recovery Countermeasure Completed Successfully!");
  console.log(`Email:    ${targetEmail}`);
  console.log(`Password: ${newPassword}`);
  console.log("Role:     admin");
  console.log("=======================================================\n");
}

resetAdmin().catch((err) => {
  console.error("Unexpected error during admin recovery:", err);
  process.exit(1);
});
