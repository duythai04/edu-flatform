using Microsoft.EntityFrameworkCore;
using EduPlatform.Application.Interfaces;
using EduPlatform.Application.DTOs.Classroom;
using EduPlatform.Infrastructure.Persistence;

namespace EduPlatform.Infrastructure.Services;

public class ClassroomService : IClassroomService
{
    private readonly AppDbContext _context;

    public ClassroomService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<ClassroomDetailDto?> GetClassroomDetailAsync(
        Guid classId,
        Guid userId)
    {
        var classroom = await _context.Classrooms
            .AsNoTracking()
            .Include(c => c.Teacher)
            .Include(c => c.ClassroomMembers)
            .Include(c => c.Assignments)
            .FirstOrDefaultAsync(c => c.Id == classId);

        if (classroom == null)
            return null;

        var isMember =
            classroom.TeacherId == userId ||
            classroom.ClassroomMembers.Any(
                m => m.UserId == userId
            );

        if (!isMember)
            return null;

        var assignmentIds = classroom.Assignments
            .Select(a => a.Id)
            .ToList();

        var submissions = await _context.Submissions
            .AsNoTracking()
            .Where(s =>
                s.StudentId == userId &&
                assignmentIds.Contains(s.AssignmentId)
            )
            .Select(s => new
            {
                s.AssignmentId,
                s.SubmittedAt
            })
            .ToListAsync();

        return new ClassroomDetailDto
        {
            Id = classroom.Id,
            Name = classroom.Name,
            ClassCode = classroom.ClassCode,
            Description = classroom.Description,
            Color = classroom.Color,
            BannerUrl = classroom.BannerUrl,
            CreatedAt = classroom.CreateAt,

            TeacherName =
                classroom.Teacher?.FullName ?? "N/A",

            StudentCount = classroom.ClassroomMembers
                .Count(m => m.Role == "Student"),

            Assignments = classroom.Assignments
                .Select(a =>
                {
                    var submission = submissions
                        .FirstOrDefault(
                            s => s.AssignmentId == a.Id
                        );

                    return new AssignmentDto
                    {
                        Id = a.Id,
                        Title = a.Title,
                        DueDate = a.DueDate,

                        SubmissionStatus = submission == null
                            ? "missing"
                            : submission.SubmittedAt > a.DueDate
                                ? "late"
                                : "submitted"
                    };
                })
                .ToList()
        };
    }
}