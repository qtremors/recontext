"use client";

import { createContext, useContext } from "react";

export type NavProject = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  /** Open plus in-progress ideas. */
  activeCount: number;
  hidden: boolean;
  hasIdeas: boolean;
};

export type ShellContextValue = { openPalette: () => void; syncing: boolean };

export const ShellContext = createContext<ShellContextValue>({ openPalette: () => {}, syncing: false });

export const useShell = () => useContext(ShellContext);
