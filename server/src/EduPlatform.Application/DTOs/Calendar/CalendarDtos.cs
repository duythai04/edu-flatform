using System.ComponentModel.DataAnnotations;

namespace EduPlatform.Application.DTOs.Calendar;

public class SaveScheduleDto
{
    public Guid ClassroomId { get; set; }

    [Required]
    [StringLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public DateTimeOffset? StartAtUtc { get; set; }

    [Required]
    public DateTimeOffset? EndAtUtc { get; set; }

    [StringLength(150)]
    public string? Location { get; set; }

    [StringLength(1000)]
    public string? Description { get; set; }
}

public record CalendarClassDto(
    Guid Id,
    string Name,
    bool CanManage
);

public record ScheduleDto(
    Guid Id,
    Guid ClassroomId,
    string ClassroomName,
    string Title,
    DateTimeOffset StartAtUtc,
    DateTimeOffset EndAtUtc,
    string? Location,
    string? Description,
    bool CanManage
);

public record CalendarDto(
    IReadOnlyList<CalendarClassDto> Classrooms,
    IReadOnlyList<ScheduleDto> Events
);