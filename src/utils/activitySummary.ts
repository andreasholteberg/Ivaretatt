/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CelebrationEvent, EventStatus } from "../types";

export interface ActivitySummary {
  handled: number;
  upcomingSoon: number;
  needsAction: number;
}

// Rolig verdioppsummering avledet fra hendelsene. Ingen lagring og ingen
// referansedato-prop: daysRemaining er allerede beregnet relativt til appens
// gjeldende dato, så «de neste N dagene» blir konsistent med resten av appen.
export function summarizeActivity(events: CelebrationEvent[], withinDays = 30): ActivitySummary {
  let handled = 0;
  let upcomingSoon = 0;
  let needsAction = 0;
  for (const event of events) {
    if (event.status === EventStatus.HANDLED) handled += 1;
    if (event.status === EventStatus.NEEDS_ACTION) needsAction += 1;
    const open =
      event.status === EventStatus.UPCOMING ||
      event.status === EventStatus.NEEDS_ACTION ||
      event.status === EventStatus.SNOOZED;
    if (open && event.daysRemaining >= 0 && event.daysRemaining <= withinDays) {
      upcomingSoon += 1;
    }
  }
  return { handled, upcomingSoon, needsAction };
}
