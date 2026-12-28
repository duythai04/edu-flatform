namespace EduPlatform.Application.DTOs.Dashboard;

public class DashboardAnnouncementDto
{
    public Guid Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string? Content { get; set; }

    public Guid ClassroomId { get; set; }

    public string ClassroomName { get; set; } = string.Empty;

    public string? TeacherId { get; set; }

    public DateTime CreatedAt { get; set; }
}