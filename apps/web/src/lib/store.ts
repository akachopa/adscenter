"use client";
import { create } from "zustand";

type Ws = { id: string; name: string; role?: string; plan?: string; agencyMode?: boolean };

type S = {
  user: any | null;
  workspaces: Ws[];
  current: Ws | null;
  setAuth: (user: any, workspaces: Ws[]) => void;
  setCurrent: (ws: Ws) => void;
  logout: () => void;
};

export const useAuth = create<S>((set) => ({
  user: null,
  workspaces: [],
  current: null,
  setAuth: (user, workspaces) => set({ user, workspaces, current: workspaces[0] || null }),
  setCurrent: (ws) => set({ current: ws }),
  logout: () => set({ user: null, workspaces: [], current: null }),
}));
