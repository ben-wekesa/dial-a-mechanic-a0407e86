/**
 * Run this ONCE to add the payment columns to your Supabase database.
 *
 * Steps:
 *  1. Go to https://supabase.com/dashboard/project/iqbirlcabsutqljdromq/settings/api
 *  2. Copy the "service_role" key (under "Project API keys")
 *  3. Run:  node apply-migration.mjs YOUR_SERVICE_ROLE_KEY
 */

const SERVICE_ROLE_KEY = process.argv[2];
const SUPABASE_URL = "https://iqbirlcabsutqljdromq.supabase.co";

if (!SERVICE_ROLE_KEY) {
  console.error("Usage: node apply-migration.mjs <service_role_key>");
  console.error("\nGet your service role key from:");
  console.error("  https://supabase.com/dashboard/project/iqbirlcabsutqljdromq/settings/api");
  process.exit(1);
}

const SQL = `
DO $$
BEGIN
  -- Create the payment_status enum if it doesn't already exist
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
    CREATE TYPE public.payment_status AS ENUM ('unpaid', 'pending', 'paid');
  END IF;

  -- Add payment_status column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'service_requests'
      AND column_name = 'payment_status'
  ) THEN
    ALTER TABLE public.service_requests
      ADD COLUMN payment_status public.payment_status NOT NULL DEFAULT 'unpaid';
  END IF;

  -- Add payment_reference column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'service_requests'
      AND column_name = 'payment_reference'
  ) THEN
    ALTER TABLE public.service_requests
      ADD COLUMN payment_reference TEXT;
  END IF;
END $$;
`;

const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/`, {
  method: "POST",
  headers: {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
  },
});

// Use the Postgres endpoint directly via the Management API
const mgmtRes = await fetch(
  `https://api.supabase.com/v1/projects/iqbirlcabsutqljdromq/database/query`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: SQL }),
  }
);

if (mgmtRes.ok) {
  console.log("✅ Migration applied successfully! Payment columns are ready.");
} else {
  // Fallback: try via the pg REST endpoint
  const pgRes = await fetch(`${SUPABASE_URL}/pg`, {
    method: "POST",
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: SQL }),
  });

  const text = await mgmtRes.text();
  console.log("\nNote: Auto-apply failed (Management API requires a Supabase personal access token).");
  console.log("Please apply the migration manually — it only takes 30 seconds:");
  console.log("\n  1. Open: https://supabase.com/dashboard/project/iqbirlcabsutqljdromq/sql/new");
  console.log("  2. Paste and run this SQL:\n");
  console.log("─".repeat(60));
  console.log(`DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
    CREATE TYPE public.payment_status AS ENUM ('unpaid', 'pending', 'paid');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'service_requests' AND column_name = 'payment_status'
  ) THEN
    ALTER TABLE public.service_requests
      ADD COLUMN payment_status public.payment_status NOT NULL DEFAULT 'unpaid',
      ADD COLUMN payment_reference TEXT;
  END IF;
END $$;`);
  console.log("─".repeat(60));
}
