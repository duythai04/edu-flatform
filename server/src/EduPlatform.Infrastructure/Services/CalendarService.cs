using EduPlatform.Application.DTOs.Calendar;
using EduPlatform.Application.Exceptions;
using EduPlatform.Application.Interfaces;
using EduPlatform.Domain.Entities;
using EduPlatform.Domain.Enums;
using EduPlatform.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EduPlatform.Infrastructure.Services;

public class CalendarService : ICalendarService
{
    private readonly AppDbContext _context;

    public CalendarService(AppDbContext context)
    {
        _context = context;
    }

    private IQueryable<Classroom> VisibleClasses(Guid userId)
    {
        return _context.Classrooms
            .AsNoTracking()
            .Where(c =>
                !c.IsDeleted &&
                (
                    c.TeacherId == userId ||
                    _context.ClassroomMembers.Any(m =>
                        m.ClassroomId == c.Id &&
                        m.UserId == userId &&
                        !m.IsDeleted
                    )
                )
            );
    }

    private IQueryable<Classroom> OwnedClasses(Guid teacherId)
    {
        return _context.Classrooms.Where(c =>
            !c.IsDeleted &&
            c.TeacherId == teacherId
        );
    }

    private async Task<Role> GetRoleAsync(
        Guid userId,
        CancellationToken ct
    )
    {
        var role = await _context.Users
            .AsNoTracking()
            .Where(u =>
                u.Id == userId &&
                !u.IsDeleted
            )
            .Select(u => (Role?)u.Role)
            .SingleOrDefaultAsync(ct);

        return role ?? throw new CalendarException(
            401,
            "Tài khoản không còn hợp lệ."
        );
    }

    public async Task<CalendarDto> GetAsync(
        Guid userId,
        DateTimeOffset from,
        DateTimeOffset to,
        CancellationToken ct = default
    )
    {
        if (
            from >= to ||
            to - from > TimeSpan.FromDays(62)
        )
        {
            throw new CalendarException(
                400,
                "Khoảng thời gian không hợp lệ."
            );
        }

        var role = await GetRoleAsync(userId, ct);

        var isTeacher = role == Role.Teacher;

        var fromUtc = from.UtcDateTime;
        var toUtc = to.UtcDateTime;

        var classes = VisibleClasses(userId);

        var classrooms = await classes
            .OrderBy(c => c.Name)
            .Select(c => new CalendarClassDto(
                c.Id,
                c.Name,
                isTeacher && c.TeacherId == userId
            ))
            .ToListAsync(ct);

        var rows = await (
            from s in _context.ClassSchedules.AsNoTracking()

            join c in classes
                on s.ClassroomId equals c.Id

            where !s.IsDeleted &&
                  s.StartAtUtc < toUtc &&
                  s.EndAtUtc > fromUtc

            orderby s.StartAtUtc, s.Id

            select new
            {
                s.Id,
                s.ClassroomId,
                ClassroomName = c.Name,
                s.Title,
                s.StartAtUtc,
                s.EndAtUtc,
                s.Location,
                s.Description,
                CanManage =
                    isTeacher &&
                    c.TeacherId == userId
            }
        ).ToListAsync(ct);

        var events = rows
            .Select(s => new ScheduleDto(
                s.Id,
                s.ClassroomId,
                s.ClassroomName,
                s.Title,
                AsUtc(s.StartAtUtc),
                AsUtc(s.EndAtUtc),
                s.Location,
                s.Description,
                s.CanManage
            ))
            .ToList();

        return new CalendarDto(
            classrooms,
            events
        );
    }

    public async Task<Guid> CreateAsync(
        Guid teacherId,
        SaveScheduleDto dto,
        CancellationToken ct = default
    )
    {
        Validate(dto);

        await EnsureTeacherAsync(teacherId, ct);

        var classroomExists = await OwnedClasses(teacherId)
            .AnyAsync(c => c.Id == dto.ClassroomId, ct);

        if (!classroomExists)
        {
            throw NotFound();
        }

        var schedule = new ClassSchedule
        {
            ClassroomId = dto.ClassroomId,

            Title = dto.Title.Trim(),

            StartAtUtc = dto.StartAtUtc!.Value.UtcDateTime,

            EndAtUtc = dto.EndAtUtc!.Value.UtcDateTime,

            Location = Optional(dto.Location),

            Description = Optional(dto.Description),

            CreateAt = DateTime.UtcNow
        };

        _context.ClassSchedules.Add(schedule);

        await _context.SaveChangesAsync(ct);

        return schedule.Id;
    }

    public async Task UpdateAsync(
        Guid teacherId,
        Guid id,
        SaveScheduleDto dto,
        CancellationToken ct = default
    )
    {
        Validate(dto);

        await EnsureTeacherAsync(teacherId, ct);

        var title = dto.Title.Trim();

        var start = dto.StartAtUtc!.Value.UtcDateTime;

        var end = dto.EndAtUtc!.Value.UtcDateTime;

        var location = Optional(dto.Location);

        var description = Optional(dto.Description);

        var now = DateTime.UtcNow;

        var ownedClasses = OwnedClasses(teacherId);

        var affected = await _context.ClassSchedules
            .Where(s =>
                s.Id == id &&
                !s.IsDeleted &&
                s.ClassroomId == dto.ClassroomId &&
                ownedClasses.Any(c =>
                    c.Id == s.ClassroomId
                )
            )
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.Title, title)
                .SetProperty(s => s.StartAtUtc, start)
                .SetProperty(s => s.EndAtUtc, end)
                .SetProperty(s => s.Location, location)
                .SetProperty(s => s.Description, description)
                .SetProperty(s => s.UpdateAt, (DateTime?)now),
                ct
            );

        if (affected == 0)
        {
            throw NotFound();
        }
    }

    public async Task DeleteAsync(
        Guid teacherId,
        Guid id,
        CancellationToken ct = default
    )
    {
        await EnsureTeacherAsync(teacherId, ct);

        var now = DateTime.UtcNow;

        var ownedClasses = OwnedClasses(teacherId);

        var affected = await _context.ClassSchedules
            .Where(s =>
                s.Id == id &&
                !s.IsDeleted &&
                ownedClasses.Any(c =>
                    c.Id == s.ClassroomId
                )
            )
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.IsDeleted, true)
                .SetProperty(s => s.UpdateAt, (DateTime?)now),
                ct
            );

        if (affected == 0)
        {
            throw NotFound();
        }
    }

    private async Task EnsureTeacherAsync(
        Guid userId,
        CancellationToken ct
    )
    {
        var role = await GetRoleAsync(userId, ct);

        if (role != Role.Teacher)
        {
            throw new CalendarException(
                403,
                "Chỉ giáo viên mới được quản lý lịch học."
            );
        }
    }

    private static void Validate(SaveScheduleDto dto)
    {
        if (
            dto.ClassroomId == Guid.Empty ||
            string.IsNullOrWhiteSpace(dto.Title) ||
            dto.Title.Trim().Length > 150 ||
            (dto.Location?.Length ?? 0) > 150 ||
            (dto.Description?.Length ?? 0) > 1000
        )
        {
            throw new CalendarException(
                400,
                "Vui lòng kiểm tra thông tin buổi học."
            );
        }

        if (
            dto.StartAtUtc is not { } start ||
            dto.EndAtUtc is not { } end ||
            start.Year < 2000 ||
            end.Year > 2100 ||
            end <= start ||
            end - start > TimeSpan.FromHours(24)
        )
        {
            throw new CalendarException(
                400,
                "Thời gian buổi học không hợp lệ. Một buổi học tối đa 24 giờ."
            );
        }
    }

    private static string? Optional(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? null
            : value.Trim();
    }

    private static DateTimeOffset AsUtc(DateTime value)
    {
        return new DateTimeOffset(
            DateTime.SpecifyKind(
                value,
                DateTimeKind.Utc
            )
        );
    }

    private static CalendarException NotFound()
    {
        return new CalendarException(
            404,
            "Không tìm thấy lịch hoặc lớp học thuộc quyền quản lý của bạn."
        );
    }
}