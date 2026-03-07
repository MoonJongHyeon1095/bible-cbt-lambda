import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthUserRow } from "../../lib/types.js";

export default class GetRecentlySignedInUsersUseCase {
  constructor(private readonly supabase: SupabaseClient) {}

  async exec(sinceIso: string): Promise<AuthUserRow[]> {
    const sinceMs = this.parseSinceMs(sinceIso);
    return this.fetchMatchedUsers(sinceMs);
  }

  private parseSinceMs(sinceIso: string) {
    const sinceMs = new Date(sinceIso).getTime();
    if (Number.isNaN(sinceMs)) {
      throw new Error(`Invalid sinceIso: ${sinceIso}`);
    }
    return sinceMs;
  }

  private async fetchMatchedUsers(sinceMs: number): Promise<AuthUserRow[]> {
    const matched: AuthUserRow[] = [];
    let page = 1;
    const perPage = 1000;

    while (true) {
      const { data, error } = await this.supabase.auth.admin.listUsers({
        page,
        perPage,
      });
      if (error) {
        throw new Error(`Failed to load users: ${error.message}`);
      }

      const users = data?.users ?? [];
      if (users.length < 1) break;

      for (const user of users) {
        const raw = user.last_sign_in_at;
        if (!raw) continue;
        const lastSignInMs = new Date(raw).getTime();
        if (Number.isNaN(lastSignInMs)) continue;
        if (lastSignInMs < sinceMs) continue;
        matched.push({
          id: user.id,
          last_sign_in_at: raw,
        });
      }

      if (users.length < perPage) break;
      page += 1;
    }

    return matched;
  }
}
