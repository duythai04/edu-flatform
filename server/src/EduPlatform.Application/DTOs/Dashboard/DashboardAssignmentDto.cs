namespace EduPlatform.Application.DTOs.Dashboard;

public class DashboardAssignmentDto
{
    public Guid Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public Guid ClassroomId { get; set; }

    public string ClassroomName { get; set; } = string.Empty;

    public DateTime DueDate { get; set; }

    public DateTime CreatedAt { get; set; }
}