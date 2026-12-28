namespace EduPlatform.Application.DTOs.Dashboard;

public class DashboardClassroomDto
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string ClassCode { get; set; } = string.Empty;

    public string? Color { get; set; }

    public string? BannerUrl { get; set; }

    public string Role { get; set; } = string.Empty;
}