using System.ComponentModel.DataAnnotations;
using EduPlatform.Domain.Enums;

namespace EduPlatform.Application.DTOs.Attendance;

public class CreateAttendanceSessionDto
{
    public Guid ClassroomId { get; set; }

    [Required, StringLength(150)]
    public string Title { get; set; } = string.Empty;
}

public class UpdateAttendanceRecordDto
{
    public Guid StudentId { get; set; }

    [Required]
    public AttendanceStatus? Status { get; set; }

    [StringLength(500)]
    public string? Note { get; set; }
}

public class UpdateAttendanceRecordsDto
{
    [Required, MinLength(1), MaxLength(500)]
    public List<UpdateAttendanceRecordDto> Records { get; set; }
        = new();
}

public class AttendanceRecordDto
{
    public Guid Id { get; set; }

    public Guid StudentId { get; set; }

    public string StudentName { get; set; } = string.Empty;

    public AttendanceStatus Status { get; set; }

    public DateTime? MarkedAtUtc { get; set; }

    public string? Note { get; set; }
}

public class AttendanceSessionSummaryDto
{
    public Guid Id { get; set; }

    public Guid ClassroomId { get; set; }

    public string ClassroomName { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public DateTime OpenedAtUtc { get; set; }

    public DateTime? ClosedAtUtc { get; set; }

    public bool IsClosed => ClosedAtUtc.HasValue;

    public int TotalStudents { get; set; }

    public int UnmarkedCount { get; set; }

    public int PresentCount { get; set; }

    public int LateCount { get; set; }

    public int AbsentCount { get; set; }

    public int ExcusedCount { get; set; }
}

public class AttendanceSessionDetailDto : AttendanceSessionSummaryDto
{
    public List<AttendanceRecordDto> Records { get; set; }
        = new();
}

public class MyAttendanceDto
{
    public Guid SessionId { get; set; }

    public Guid ClassroomId { get; set; }

    public string ClassroomName { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public DateTime OpenedAtUtc { get; set; }

    public DateTime? ClosedAtUtc { get; set; }

    public AttendanceStatus Status { get; set; }

    public DateTime? MarkedAtUtc { get; set; }

    public string? Note { get; set; }
}

public class AttendancePageDto<T>
{
    public List<T> Items { get; set; } = new();

    public int Page { get; set; }

    public int PageSize { get; set; }

    public int TotalCount { get; set; }

    public int TotalPages => PageSize > 0
        ? (int)Math.Ceiling((double)TotalCount / PageSize)
        : 0;
}