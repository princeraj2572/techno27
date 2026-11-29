"use client";
// One way to report the result of an action across the dashboards: a toast, bottom-right.
// Mistakes in a form field stay inline next to the field; everything else goes through here.
import { toast } from "@/hooks/use-toast";

export const notify = {
  success: (title: string, description?: string) => toast({ variant: "success", title, description, duration: 4000 }),
  error: (title: string, description?: string) => toast({ variant: "destructive", title, description, duration: 8000, type: "foreground" }),
  info: (title: string, description?: string) => toast({ title, description, duration: 5000 }),
};

/** The message from a thrown error, or a fallback that says what failed. */
export const reason = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
