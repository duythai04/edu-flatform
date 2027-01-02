namespace EduPlatform.Application.DTOs.Students;

public record ManagedClassroomDto(
    Guid Id,
    string Name,
    int StudentCount
);

public record StudentSummaryDto(
    Guid Id,
    string FullName,
    string Email,
    DateTimeOffset? JoinedAtUtc
);

public record StudentPageDto(
    IReadOnlyList<StudentSummaryDto> Items,
    int TotalCount,
    int Page,
    int PageSize
);

public record StudentAttendanceSummaryDto(
    int TotalSessions,
    int Present,
    int Late,
    int Absent,
    int Excused,
    int Unmarked
);

public record StudentDetailDto(
    StudentSummaryDto Student,
    Guid ClassroomId,
    string ClassroomName,
    StudentAttendanceSummaryDto Attendance
);