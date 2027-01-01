using EduPlatform.Application.DTOs.Calendar;

namespace EduPlatform.Application.Interfaces;

public interface ICalendarService
{
    Task<CalendarDto> GetAsync(
        Guid userId,
        DateTimeOffset from,
        DateTimeOffset to,
        CancellationToken ct = default
    );

    Task<Guid> CreateAsync(
        Guid teacherId,
        SaveScheduleDto dto,
        CancellationToken ct = default
    );

    Task UpdateAsync(
        Guid teacherId,
        Guid id,
        SaveScheduleDto dto,
        CancellationToken ct = default
    );

    Task DeleteAsync(
        Guid teacherId,
        Guid id,
        CancellationToken ct = default
    );
}