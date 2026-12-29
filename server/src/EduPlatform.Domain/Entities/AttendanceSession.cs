using EduPlatform.Domain.Common;

namespace EduPlatform.Domain.Entities;

public class AttendanceSession : BaseEntity
{
    public Guid ClassroomId { get; set; }

    public Guid CreatedById { get; set; }

    public string Title { get; set; } = string.Empty;

    public DateTime OpenedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime? ClosedAtUtc { get; set; }

    public string? QrTokenHash { get; set; }

    public DateTime? QrExpiresAtUtc { get; set; }

    public virtual Classroom Classroom { get; set; } = null!;

    public virtual User CreatedBy { get; set; } = null!;

    public virtual ICollection<AttendanceRecord> Records { get; set; }
        = new List<AttendanceRecord>();
}