namespace EduPlatform.Application.DTOs.Dashboard;

public class DashboardDto
{
    public List<DashboardClassroomDto> Classrooms { get; set; } = new();

    public List<DashboardAnnouncementDto> Announcements { get; set; } = new();

    public List<DashboardAssignmentDto> UpcomingAssignments { get; set; } = new();
}