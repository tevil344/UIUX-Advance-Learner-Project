import { create } from "zustand";
import { isMockSupabase, supabase } from "@/lib/supabase";
import { logger } from "@/lib/logger";
import { generateAliasSet } from "@/lib/constants";
import type { LanguageCode } from "@/lib/i18n";

interface User {
  id: string;
  alias: string;
  language: LanguageCode;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isOnboarded: boolean;
  error: string | null;

  // Actions
  initialize: () => Promise<void>;
  signInAnonymously: (alias: string, language: LanguageCode) => Promise<void>;
  completeOnboarding: () => void;
  setLanguage: (language: LanguageCode) => Promise<void>;
  setAlias: (alias: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isOnboarded: false,
  error: null,

  initialize: async () => {
    try {
      set({ isLoading: true, error: null });

      if (isMockSupabase) {
        set({ isLoading: false, isOnboarded: false });
        return;
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session?.user) {
        set({ user: null, isLoading: false, isOnboarded: false });
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("id, alias, language")
        .eq("id", session.user.id)
        .single();

      if (profileError) {
        throw profileError;
      }

      set({
        user: {
          id: profile.id,
          alias: profile.alias,
          language: profile.language as LanguageCode,
        },
        isLoading: false,
        isOnboarded: true,
      });
    } catch (err) {
      logger.error("Failed to initialize auth", err);
      set({ isLoading: false, error: "Failed to initialize" });
    }
  },

  signInAnonymously: async (alias: string, language: LanguageCode) => {
    try {
      set({ isLoading: true, error: null });

      if (isMockSupabase) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        set({
          user: { id: "mocked-uuid", alias, language },
          isOnboarded: false,
          isLoading: false,
        });
        return;
      }

      const { data: authData, error: authError } =
        await supabase.auth.signInAnonymously();

      if (authError) {
        throw authError;
      }

      const authUserId = authData.user?.id;
      if (!authUserId) {
        throw new Error("Anonymous sign-in did not return user id");
      }

      const { error: upsertError } = await supabase.from("users").upsert(
        {
          id: authUserId,
          alias,
          language,
        },
        { onConflict: "id" }
      );

      if (upsertError) {
        throw upsertError;
      }

      set({
        user: { id: authUserId, alias, language },
        isOnboarded: false,
        isLoading: false,
      });

      logger.info("Anonymous sign-in completed", { alias });
    } catch (err) {
      logger.error("Sign-in failed", err);
      set({ isLoading: false, error: "Sign-in failed" });
    }
  },

  completeOnboarding: () => {
    set({ isOnboarded: true });
  },

  setLanguage: async (language: LanguageCode) => {
    const { user } = get();
    if (!user) return;

    try {
      if (!isMockSupabase) {
        const { error } = await supabase
          .from("users")
          .update({ language })
          .eq("id", user.id);
        if (error) throw error;
      }

      set({ user: { ...user, language } });
    } catch (err) {
      logger.error("Failed to update language", err);
    }
  },

  setAlias: async (alias: string) => {
    const { user } = get();
    if (!user) return;

    try {
      if (!isMockSupabase) {
        const { error } = await supabase
          .from("users")
          .update({ alias })
          .eq("id", user.id);
        if (error) throw error;
      }

      set({ user: { ...user, alias } });
    } catch (err) {
      logger.error("Failed to update alias", err);
    }
  },

  signOut: async () => {
    try {
      if (!isMockSupabase) {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }
      set({ user: null, isOnboarded: false });
    } catch (err) {
      logger.error("Sign-out failed", err);
    }
  },

  clearError: () => set({ error: null }),
}));

// Re-export helper for alias generation
export { generateAliasSet };
