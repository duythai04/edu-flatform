using EduPlatform.Domain.Common;

namespace EduPlatform.Domain.Entities;

public class ClassSchedule : BaseEntity
{
    public Guid ClassroomId { get; set; }

    public string Title { get; set; } = string.Empty;

    public DateTime StartAtUtc { get; set; }

    public DateTime EndAtUtc { get; set; }

    public string? Location { get; set; }

    public string? Description { get; set; }

    public virtual Classroom Classroom { get; set; } = null!;
}