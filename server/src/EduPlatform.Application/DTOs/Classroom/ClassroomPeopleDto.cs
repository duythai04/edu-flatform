namespace EduPlatform.Application.DTOs.Classroom;

public record ClassroomPersonDto(
    Guid Id,
    string FullName
);

public record ClassroomPeopleDto(
    Guid TeacherId,
    string TeacherName,
    IReadOnlyList<ClassroomPersonDto> Students,
    int StudentCount,
    int Page,
    int PageSize
);