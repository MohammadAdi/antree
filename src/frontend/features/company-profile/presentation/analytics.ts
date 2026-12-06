export type Visit = {
  id: string;
  branchId: string;
  time: string;
  calledAt?: string;
  completedAt?: string;
};

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Jakarta",
});

export function dateKey(date: Date) {
  const parts = dayFormat.formatToParts(date);
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)?.value).join("-");
}

export function addDays(day: string, offset: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function demoVisits(today: string): Visit[] {
  const patterns = [
    { branchId: "menteng", volumes: [36, 42, 0, 58, 39, 51], baseWait: 4, waitSpread: 3 },
    { branchId: "kemang", volumes: [14, 26, 0, 31, 17, 22], baseWait: 12, waitSpread: 6 },
  ];

  return patterns.flatMap(({ branchId, volumes, baseWait, waitSpread }) => (
    volumes.flatMap((volume, dayIndex) => {
      const day = addDays(today, dayIndex - volumes.length);
      const opening = Date.parse(`${day}T08:00:00+07:00`);
      return Array.from({ length: volume }, (_, index) => {
        const issued = opening + index * 8 * 60_000;
        if (index % 17 === 0) return { id: `sample-${branchId}-${day}-${index}`, branchId, time: new Date(issued).toISOString() };
        const called = issued + (baseWait + (index % 4) * waitSpread) * 60_000;
        return {
          id: `sample-${branchId}-${day}-${index}`,
          branchId,
          time: new Date(issued).toISOString(),
          calledAt: new Date(called).toISOString(),
          completedAt: index % 13 === 0 ? undefined : new Date(called + (5 + index % 7) * 60_000).toISOString(),
        };
      });
    })
  ));
}

export function summarizeVisits(tickets: Visit[], from: string, to: string) {
  const inRange = (timestamp: string) => {
    const day = dateKey(new Date(timestamp));
    return day >= from && day <= to;
  };
  const issuedByDay = new Map<string, number>();
  const completedByDay = new Map<string, number>();
  const waits: number[] = [];
  let issued = 0;
  let completed = 0;

  for (const ticket of new Map(tickets.map((item) => [item.id, item])).values()) {
    if (inRange(ticket.time)) {
      issued += 1;
      const day = dateKey(new Date(ticket.time));
      issuedByDay.set(day, (issuedByDay.get(day) ?? 0) + 1);
    }
    if (ticket.completedAt && inRange(ticket.completedAt)) {
      completed += 1;
      const day = dateKey(new Date(ticket.completedAt));
      completedByDay.set(day, (completedByDay.get(day) ?? 0) + 1);
    }
    if (ticket.calledAt && inRange(ticket.calledAt)) {
      const minutes = (Date.parse(ticket.calledAt) - Date.parse(ticket.time)) / 60_000;
      if (minutes >= 0) waits.push(minutes);
    }
  }

  waits.sort((a, b) => a - b);
  return {
    issued, completed, issuedByDay, completedByDay, called: waits.length,
    average: waits.length ? waits.reduce((sum, value) => sum + value, 0) / waits.length : null,
    p90: waits.length ? waits[Math.ceil(waits.length * 0.9) - 1] : null,
  };
}
