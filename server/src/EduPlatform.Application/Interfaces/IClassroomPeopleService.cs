using EduPlatform.Application.DTOs.Classroom;

namespace EduPlatform.Application.Interfaces;

public interface IClassroomPeopleService
{
    Task<ClassroomPeopleDto?> GetAsync(
        Guid userId,
        Guid classroomId,
        int page,
        int pageSize,
        CancellationToken ct
    );
}