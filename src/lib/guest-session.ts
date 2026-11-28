"use client";

import type { DeliveryAddress, GuestInfo } from "@/lib/api";

/**
 * Guest checkout details, persisted across the Paystack redirect.
 *
 * A guest leaves the site to pay and comes back to `/checkout/callback`,
 * where verification needs their email again. Nothing sensitive is stored —
 * contact and delivery details only, cleared as soon as the order is
 * confirmed.
 */

const KEY = "alabamart.guest-checkout";

export interface GuestSession {
  guest: GuestInfo;
  address: DeliveryAddress;
  total: number;
  savedAt: number;
}

export function saveGuestSession(session: Omit<GuestSession, "savedAt">) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...session, savedAt: Date.now() }));
  } catch {
    // Private mode or blocked storage; verification falls back to asking.
  }
}

export function readGuestSession(): GuestSession | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as GuestSession) : null;
  } catch {
    return null;
  }
}

export function clearGuestSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}
