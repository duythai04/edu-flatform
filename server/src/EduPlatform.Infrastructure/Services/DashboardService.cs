using EduPlatform.Application.DTOs.Dashboard;
using EduPlatform.Application.Interfaces;
using EduPlatform.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EduPlatform.Infrastructure.Services;

public class DashboardService : IDashboardService
{
    private readonly AppDbContext _context;

    public DashboardService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardDto> GetDashboardAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;

        var classroomQuery = _context.Classrooms
            .AsNoTracking()
            .Where(c =>
                c.TeacherId == userId ||
                c.ClassroomMembers.Any(m => m.UserId == userId)
            );

        var classrooms = await classroomQuery
            .OrderBy(c => c.Name)
            .Select(c => new DashboardClassroomDto
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                ClassCode = c.ClassCode,
                Color = c.Color,
                BannerUrl = c.BannerUrl,
                Role = c.TeacherId == userId
                    ? "Teacher"
                    : "Member"
            })
            .ToListAsync(cancellationToken);

        if (classrooms.Count == 0)
        {
            return new DashboardDto();
        }

        var announcements = await (
            from announcement in _context.Announcements.AsNoTracking()
            join classroom in classroomQuery
                on announcement.ClassRoomId equals classroom.Id
            orderby announcement.CreatedAt descending
            select new DashboardAnnouncementDto
            {
                Id = announcement.Id,
                Title = announcement.Title,
                Content = announcement.Content,
                ClassroomId = classroom.Id,
                ClassroomName = classroom.Name,
                TeacherId = announcement.TeacherId,
                CreatedAt = announcement.CreatedAt
            }
        ).ToListAsync(cancellationToken);

        var upcomingAssignments = await (
            from assignment in _context.Assignments.AsNoTracking()
            join classroom in classroomQuery
                on assignment.ClassroomId equals classroom.Id
            where assignment.DueDate > now
            orderby assignment.DueDate
            select new DashboardAssignmentDto
            {
                Id = assignment.Id,
                Title = assignment.Title,
                Description = assignment.Description,
                ClassroomId = classroom.Id,
                ClassroomName = classroom.Name,
                DueDate = assignment.DueDate,
                CreatedAt = assignment.CreatedAt
            }
        ).ToListAsync(cancellationToken);

        return new DashboardDto
        {
            Classrooms = classrooms,
            Announcements = announcements,
            UpcomingAssignments = upcomingAssignments
        };
    }
}