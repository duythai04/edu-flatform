using EduPlatform.Domain.Common;
using EduPlatform.Domain.Enums;

namespace EduPlatform.Domain.Entities;

public class AttendanceRecord : BaseEntity
{
    public Guid AttendanceSessionId { get; set; }

    public Guid StudentId { get; set; }

    public AttendanceStatus Status { get; set; }
        = AttendanceStatus.Unmarked;

    public DateTime? MarkedAtUtc { get; set; }

    public Guid? MarkedById { get; set; }

    public string? Note { get; set; }

    public virtual AttendanceSession AttendanceSession { get; set; }
        = null!;

    public virtual User Student { get; set; } = null!;

    public virtual User? MarkedBy { get; set; }
}