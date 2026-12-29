using System.ComponentModel.DataAnnotations;
using EduPlatform.Domain.Enums;

namespace EduPlatform.Application.DTOs.Attendance;

public class IssueAttendanceQrDto
{
    [Range(30, 300)]
    public int ExpiresInSeconds { get; set; } = 120;
}

public class AttendanceQrDto
{
    public Guid SessionId { get; set; }

    public string Code { get; set; } = string.Empty;

    public DateTime ExpiresAtUtc { get; set; }
}

public class CheckInAttendanceDto
{
    public Guid SessionId { get; set; }

    [Required]
    [StringLength(64, MinimumLength = 64)]
    public string Code { get; set; } = string.Empty;
}

public class AttendanceCheckInResultDto
{
    public Guid SessionId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string ClassroomName { get; set; } = string.Empty;

    public AttendanceStatus Status { get; set; }

    public DateTime? MarkedAtUtc { get; set; }

    public bool AlreadyCheckedIn { get; set; }
}