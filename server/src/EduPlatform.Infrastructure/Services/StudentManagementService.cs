using EduPlatform.Application.DTOs.Students;
using EduPlatform.Application.Exceptions;
using EduPlatform.Application.Interfaces;
using EduPlatform.Domain.Entities;
using EduPlatform.Domain.Enums;
using EduPlatform.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EduPlatform.Infrastructure.Services;

public class StudentManagementService : IStudentManagementService
{
    private readonly AppDbContext _context;

    public StudentManagementService(AppDbContext context)
    {
        _context = context;
    }

    private IQueryable<Classroom> OwnedClassrooms(Guid teacherId)
    {
        return _context.Classrooms
            .AsNoTracking()
            .Where(c =>
                !c.IsDeleted &&
                c.TeacherId == teacherId
            );
    }

    private IQueryable<ClassroomMember> ActiveMembers(Guid classroomId)
    {
        return _context.ClassroomMembers
            .Where(m =>
                m.ClassroomId == classroomId &&
                !m.IsDeleted &&
                !m.User.IsDeleted &&
                m.User.Role == Role.Student
            );
    }

    private IQueryable<User> ActiveStudents(
        Guid teacherId,
        Guid classroomId
    )
    {
        var members = ActiveMembers(classroomId);

        var classrooms = OwnedClassrooms(teacherId);

        return _context.Users
            .AsNoTracking()
            .Where(u =>
                !u.IsDeleted &&
                u.Role == Role.Student &&
                members.Any(m => m.UserId == u.Id) &&
                classrooms.Any(c => c.Id == classroomId)
            );
    }

    public async Task<IReadOnlyList<ManagedClassroomDto>>
        GetClassroomsAsync(
            Guid teacherId,
            CancellationToken ct
        )
    {
        await EnsureTeacherAsync(teacherId, ct);

        return await OwnedClassrooms(teacherId)
            .OrderBy(c => c.Name)
            .ThenBy(c => c.Id)
            .Select(c => new ManagedClassroomDto(
                c.Id,
                c.Name,
                _context.ClassroomMembers
                    .Where(m =>
                        m.ClassroomId == c.Id &&
                        !m.IsDeleted &&
                        !m.User.IsDeleted &&
                        m.User.Role == Role.Student
                    )
                    .Select(m => m.UserId)
                    .Distinct()
                    .Count()
            ))
            .ToListAsync(ct);
    }

    public async Task<StudentPageDto> GetStudentsAsync(
        Guid teacherId,
        Guid classroomId,
        string? search,
        int page,
        int pageSize,
        CancellationToken ct
    )
    {
        if (
            page < 1 ||
            page > 100000 ||
            pageSize < 1 ||
            pageSize > 100
        )
        {
            throw new StudentManagementException(
                400,
                "Tham số phân trang không hợp lệ."
            );
        }

        search = search?.Trim();

        if (search is { Length: > 150 })
        {
            throw new StudentManagementException(
                400,
                "Từ khóa tìm kiếm tối đa 150 ký tự."
            );
        }

        await EnsureTeacherAsync(teacherId, ct);

        await RequireClassroomAsync(
            teacherId,
            classroomId,
            ct
        );

        var students = ActiveStudents(
            teacherId,
            classroomId
        );

        var members = ActiveMembers(classroomId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            students = students.Where(u =>
                u.FullName.Contains(search) ||
                u.Email.Contains(search)
            );
        }

        var totalCount = await students.CountAsync(ct);

        var rows = await students
            .OrderBy(u => u.FullName)
            .ThenBy(u => u.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new
            {
                u.Id,

                u.FullName,

                u.Email,

                JoinedAt = members
                    .Where(m => m.UserId == u.Id)
                    .Select(m => (DateTime?)m.CreateAt)
                    .Min()
            })
            .ToListAsync(ct);

        var items = rows.Select(u => new StudentSummaryDto(
            u.Id,
            u.FullName,
            u.Email,
            AsUtc(u.JoinedAt)
        )).ToList();

        return new StudentPageDto(
            items,
            totalCount,
            page,
            pageSize
        );
    }

    public async Task<StudentDetailDto> GetDetailAsync(
        Guid teacherId,
        Guid classroomId,
        Guid studentId,
        CancellationToken ct
    )
    {
        await EnsureTeacherAsync(teacherId, ct);

        var classroom = await RequireClassroomAsync(
            teacherId,
            classroomId,
            ct
        );

        var members = ActiveMembers(classroomId);

        var student = await ActiveStudents(
                teacherId,
                classroomId
            )
            .Where(u => u.Id == studentId)
            .Select(u => new
            {
                u.Id,

                u.FullName,

                u.Email,

                JoinedAt = members
                    .Where(m => m.UserId == u.Id)
                    .Select(m => (DateTime?)m.CreateAt)
                    .Min()
            })
            .SingleOrDefaultAsync(ct);

        if (student is null)
        {
            throw StudentNotFound();
        }

        // thống kê điểm danh của các phiên đã đóng
        var counts = await _context.AttendanceRecords
            .AsNoTracking()
            .Where(r =>
                !r.IsDeleted &&
                r.StudentId == studentId &&
                !r.AttendanceSession.IsDeleted &&
                r.AttendanceSession.ClassroomId == classroomId &&
                r.AttendanceSession.ClosedAtUtc != null &&
                !r.AttendanceSession.Classroom.IsDeleted &&
                r.AttendanceSession.Classroom.TeacherId == teacherId
            )
            .GroupBy(r => r.Status)
            .Select(g => new
            {
                Status = g.Key,
                Count = g.Count()
            })
            .ToListAsync(ct);

        int Count(AttendanceStatus status)
        {
            return counts
                .FirstOrDefault(x => x.Status == status)
                ?.Count ?? 0;
        }

        var attendance = new StudentAttendanceSummaryDto(
            counts.Sum(x => x.Count),

            Count(AttendanceStatus.Present),

            Count(AttendanceStatus.Late),

            Count(AttendanceStatus.Absent),

            Count(AttendanceStatus.Excused),

            Count(AttendanceStatus.Unmarked)
        );

        return new StudentDetailDto(
            new StudentSummaryDto(
                student.Id,
                student.FullName,
                student.Email,
                AsUtc(student.JoinedAt)
            ),

            classroom.Id,

            classroom.Name,

            attendance
        );
    }

    public async Task RemoveAsync(
        Guid teacherId,
        Guid classroomId,
        Guid studentId,
        CancellationToken ct
    )
    {
        await EnsureTeacherAsync(teacherId, ct);

        await RequireClassroomAsync(
            teacherId,
            classroomId,
            ct
        );

        var classrooms = OwnedClassrooms(teacherId);

        var now = DateTime.UtcNow;

        // xóa mềm thành viên, giữ lại dữ liệu học tập
        var affected = await ActiveMembers(classroomId)
            .Where(m =>
                m.UserId == studentId &&
                classrooms.Any(c => c.Id == m.ClassroomId)
            )
            .ExecuteUpdateAsync(setters => setters

                .SetProperty(m => m.IsDeleted, true)

                .SetProperty(
                    m => m.UpdateAt,
                    (DateTime?)now
                ),

                ct
            );

        if (affected == 0)
        {
            throw StudentNotFound();
        }
    }

    private async Task EnsureTeacherAsync(
        Guid teacherId,
        CancellationToken ct
    )
    {
        var role = await _context.Users
            .AsNoTracking()
            .Where(u =>
                u.Id == teacherId &&
                !u.IsDeleted
            )
            .Select(u => (Role?)u.Role)
            .SingleOrDefaultAsync(ct);

        if (role is null)
        {
            throw new StudentManagementException(
                401,
                "Tài khoản không còn hợp lệ."
            );
        }

        if (role != Role.Teacher)
        {
            throw new StudentManagementException(
                403,
                "Chỉ giảng viên được quản lý học sinh."
            );
        }
    }

    private async Task<Classroom> RequireClassroomAsync(
        Guid teacherId,
        Guid classroomId,
        CancellationToken ct
    )
    {
        var classroom = await OwnedClassrooms(teacherId)
            .SingleOrDefaultAsync(
                c => c.Id == classroomId,
                ct
            );

        return classroom
            ?? throw new StudentManagementException(
                404,
                "Không tìm thấy lớp học thuộc quyền quản lý của bạn."
            );
    }

    private static DateTimeOffset? AsUtc(DateTime? value)
    {
        return value.HasValue
            ? new DateTimeOffset(
                DateTime.SpecifyKind(
                    value.Value,
                    DateTimeKind.Utc
                )
            )
            : null;
    }

    private static StudentManagementException StudentNotFound()
    {
        return new StudentManagementException(
            404,
            "Không tìm thấy học sinh trong lớp."
        );
    }
}