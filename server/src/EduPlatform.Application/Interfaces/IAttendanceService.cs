using EduPlatform.Application.DTOs.Attendance;

namespace EduPlatform.Application.Interfaces;

public interface IAttendanceService
{
    Task<AttendanceSessionDetailDto> CreateAsync(
        Guid teacherId,
        CreateAttendanceSessionDto dto,
        CancellationToken ct = default
    );

    Task<AttendancePageDto<AttendanceSessionSummaryDto>>
        GetByClassroomAsync(
            Guid teacherId,
            Guid classroomId,
            int page,
            int pageSize,
            CancellationToken ct = default
        );

    Task<AttendanceSessionDetailDto> GetDetailAsync(
        Guid teacherId,
        Guid sessionId,
        CancellationToken ct = default
    );

    Task<AttendanceSessionDetailDto> UpdateRecordsAsync(
        Guid teacherId,
        Guid sessionId,
        UpdateAttendanceRecordsDto dto,
        CancellationToken ct = default
    );

    Task<AttendanceSessionDetailDto> CloseAsync(
        Guid teacherId,
        Guid sessionId,
        CancellationToken ct = default
    );

    Task<AttendancePageDto<MyAttendanceDto>> GetMyHistoryAsync(
        Guid studentId,
        int page,
        int pageSize,
        CancellationToken ct = default
    );
}