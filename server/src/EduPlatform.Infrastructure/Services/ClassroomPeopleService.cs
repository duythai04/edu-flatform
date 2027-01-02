using EduPlatform.Application.DTOs.Classroom;
using EduPlatform.Application.Interfaces;
using EduPlatform.Domain.Enums;
using EduPlatform.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EduPlatform.Infrastructure.Services;

public class ClassroomPeopleService : IClassroomPeopleService
{
    private readonly AppDbContext _context;

    public ClassroomPeopleService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<ClassroomPeopleDto?> GetAsync(
        Guid userId,
        Guid classroomId,
        int page,
        int pageSize,
        CancellationToken ct
    )
    {
        var role = await _context.Users
            .AsNoTracking()
            .Where(u => u.Id == userId && !u.IsDeleted)
            .Select(u => (Role?)u.Role)
            .SingleOrDefaultAsync(ct);

        if (role != Role.Teacher && role != Role.Student)
            return null;

        var visibleClassrooms = _context.Classrooms
            .AsNoTracking()
            .Where(c =>
                c.Id == classroomId &&
                !c.IsDeleted
            );

        if (role == Role.Teacher)
        {
            visibleClassrooms = visibleClassrooms
                .Where(c => c.TeacherId == userId);
        }
        else
        {
            visibleClassrooms = visibleClassrooms
                .Where(c =>
                    _context.ClassroomMembers.Any(m =>
                        m.ClassroomId == c.Id &&
                        m.UserId == userId &&
                        !m.IsDeleted
                    )
                );
        }

        var classroom = await visibleClassrooms
            .Select(c => new
            {
                c.TeacherId,
                TeacherName = c.Teacher.FullName
            })
            .SingleOrDefaultAsync(ct);

        if (classroom is null)
            return null;

        var students = _context.Users
            .AsNoTracking()
            .Where(u =>
                !u.IsDeleted &&
                u.Role == Role.Student &&
                _context.ClassroomMembers.Any(m =>
                    m.ClassroomId == classroomId &&
                    m.UserId == u.Id &&
                    !m.IsDeleted
                ) &&
                visibleClassrooms.Any(c =>
                    c.Id == classroomId
                )
            );

        var count = await students.CountAsync(ct);

        var items = await students
            .OrderBy(u => u.FullName)
            .ThenBy(u => u.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new ClassroomPersonDto(
                u.Id,
                u.FullName
            ))
            .ToListAsync(ct);

        return new ClassroomPeopleDto(
            classroom.TeacherId,
            classroom.TeacherName,
            items,
            count,
            page,
            pageSize
        );
    }
}