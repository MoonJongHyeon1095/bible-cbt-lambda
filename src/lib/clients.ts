import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import type { Env } from "./env.js";

export const createSupabaseAdmin = (env: Env) =>
  createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

export const createOpenAiClient = (env: Env) =>
  new OpenAI({ apiKey: env.OPENAI_API_KEY });
