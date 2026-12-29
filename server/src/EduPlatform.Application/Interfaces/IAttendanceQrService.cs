using EduPlatform.Application.DTOs.Attendance;

namespace EduPlatform.Application.Interfaces;

public interface IAttendanceQrService
{
    Task<AttendanceQrDto> GenerateAsync(
        Guid teacherId,
        Guid sessionId,
        IssueAttendanceQrDto dto,
        CancellationToken ct = default
    );

    Task<AttendanceCheckInResultDto> CheckInAsync(
        Guid studentId,
        CheckInAttendanceDto dto,
        CancellationToken ct = default
    );
}