namespace EduPlatform.Application.DTOs.Classroom;

public class ClassroomDetailDto
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string ClassCode { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string TeacherName { get; set; } = string.Empty;

    public int StudentCount { get; set; }

    public DateTime CreatedAt { get; set; }

    public string? Color { get; set; }

    public string? BannerUrl { get; set; }

    public List<AssignmentDto> Assignments { get; set; } = new();
}

public class AssignmentDto
{
    public Guid Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public DateTime DueDate { get; set; }

    public string SubmissionStatus { get; set; } = string.Empty;
}