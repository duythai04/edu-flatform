using EduPlatform.Application.DTOs.Students;

namespace EduPlatform.Application.Interfaces;

public interface IStudentManagementService
{
    Task<IReadOnlyList<ManagedClassroomDto>> GetClassroomsAsync(
        Guid teacherId,
        CancellationToken ct
    );

    Task<StudentPageDto> GetStudentsAsync(
        Guid teacherId,
        Guid classroomId,
        string? search,
        int page,
        int pageSize,
        CancellationToken ct
    );

    Task<StudentDetailDto> GetDetailAsync(
        Guid teacherId,
        Guid classroomId,
        Guid studentId,
        CancellationToken ct
    );

    Task RemoveAsync(
        Guid teacherId,
        Guid classroomId,
        Guid studentId,
        CancellationToken ct
    );
}