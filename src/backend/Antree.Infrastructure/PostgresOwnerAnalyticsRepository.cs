using System.Collections.Generic;

namespace Antree.Infrastructure;

internal sealed class PostgresOwnerAnalyticsRepository(QueueDb db) : ScopedRepository(db), IOwnerAnalyticsRepository
{
    public async Task<OwnerAnalyticsView?> Read(GetOwnerAnalytics query, CancellationToken ct)
    {
        var branches = Db.Branches.AsNoTracking().Where(branch => branch.TenantId == query.TenantId);
        if (query.BranchId is Guid branchId) branches = branches.Where(branch => branch.Id == branchId);

        var branchRows = await branches.OrderBy(branch => branch.Name).ThenBy(branch => branch.Id)
            .Select(branch => new { branch.Id, branch.Name, branch.TimeZone }).ToListAsync(ct);
        if (query.BranchId.HasValue && branchRows.Count == 0) return null;
        var report = branchRows.ToDictionary(x => x.Id,
            x => new BranchCounts(x.Name, TimeZoneInfo.FindSystemTimeZoneById(x.TimeZone)));

        // Widen the UTC read once, then use each branch's configured time zone for calendar dates.
        var start = new DateTimeOffset(query.From.AddDays(-1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
        var end = new DateTimeOffset(query.To.AddDays(2).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
        var rows = Db.Tickets.AsNoTracking().Where(ticket => ticket.TenantId == query.TenantId &&
            ((ticket.CreatedAt >= start && ticket.CreatedAt < end) ||
             (ticket.CalledAt >= start && ticket.CalledAt < end) ||
             (ticket.CompletedAt >= start && ticket.CompletedAt < end)));
        if (query.BranchId is Guid selected) rows = rows.Where(ticket => ticket.BranchId == selected);

        var dayCount = query.To.DayNumber - query.From.DayNumber + 1;
        var issued = new int[dayCount];
        var completed = new int[dayCount];
        var allWaits = new List<double>();
        await foreach (var ticket in rows.Select(x => new {
            x.BranchId, x.CreatedAt, x.CalledAt, x.CompletedAt,
        }).AsAsyncEnumerable().WithCancellation(ct))
        {
            if (!report.TryGetValue(ticket.BranchId, out var branch)) continue;

            var issueDay = Index(ticket.CreatedAt, branch.Zone, query.From);
            if (issueDay >= 0 && issueDay < dayCount)
            {
                issued[issueDay]++;
                branch.Issued++;
            }
            if (ticket.CompletedAt is DateTimeOffset finished)
            {
                var day = Index(finished, branch.Zone, query.From);
                if (day >= 0 && day < dayCount) completed[day]++;
            }
            if (ticket.CalledAt is DateTimeOffset called && called >= ticket.CreatedAt)
            {
                var day = Index(called, branch.Zone, query.From);
                if (day >= 0 && day < dayCount)
                {
                    var minutes = (called - ticket.CreatedAt).TotalMinutes;
                    allWaits.Add(minutes);
                    branch.Waits.Add(minutes);
                }
            }
        }

        var daily = Enumerable.Range(0, dayCount)
            .Select(day => new AnalyticsDay(query.From.AddDays(day), issued[day], completed[day])).ToArray();
        var summaries = report.Select(x => new AnalyticsBranch(x.Key, x.Value.Name, x.Value.Issued,
                x.Value.Waits.Count, P90(x.Value.Waits)))
            .OrderByDescending(x => x.Issued).ThenBy(x => x.Name).ToArray();
        return new OwnerAnalyticsView(issued.Sum(), completed.Sum(), allWaits.Count,
            allWaits.Count == 0 ? null : allWaits.Average(), P90(allWaits), daily, summaries);
    }

    private static int Index(DateTimeOffset timestamp, TimeZoneInfo zone, DateOnly from) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(timestamp, zone).DateTime).DayNumber - from.DayNumber;

    private static double? P90(List<double> waits)
    {
        if (waits.Count == 0) return null;
        waits.Sort();
        return waits[(int)Math.Ceiling(waits.Count * .9) - 1];
    }

    private sealed class BranchCounts(string name, TimeZoneInfo zone)
    {
        public string Name { get; } = name;
        public TimeZoneInfo Zone { get; } = zone;
        public int Issued { get; set; }
        public List<double> Waits { get; } = [];
    }
}
