"use server";

import { SUPABASE_TABLES } from "@/lib/supabase/constants";
import { createClient } from "@/lib/supabase/server";

export async function getPersonalExpensesCount(): Promise<number> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return 0;
  }

  const { count, error } = await supabase
    .from(SUPABASE_TABLES.EXPENSES)
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .filter("collection_id", "is", "null");

  if (error) {
    throw new Error(
      error.details ?? error.message ?? "Failed to count expenses",
    );
  }

  return count ?? 0;
}
