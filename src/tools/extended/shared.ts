import { snowflake } from "../../schemas.js";

export function queryOf(values: Record<string, string | number | undefined>): URLSearchParams {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) query.set(key, String(value));
  }
  return query;
}

export const lobbyId = snowflake.describe("Lobby id.");
