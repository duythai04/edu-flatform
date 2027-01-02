using System.Security.Claims;
using EduPlatform.Application.Exceptions;
using EduPlatform.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduPlatform.API.Controllers;

[ApiController]
[Route("api/students")]
[Authorize(Roles = "Teacher")]
public class StudentsController : ControllerBase
{
    private readonly IStudentManagementService _service;

    public StudentsController(
        IStudentManagementService service
    )
    {
        _service = service;
    }

    [HttpGet("classrooms")]
    public Task<IActionResult> GetClassrooms(
        CancellationToken ct
    )
    {
        return RunAsync(async teacherId =>
        {
            var result = await _service.GetClassroomsAsync(
                teacherId,
                ct
            );

            return Ok(result);
        });
    }

    [HttpGet("classroom/{classroomId:guid}")]
    public Task<IActionResult> GetStudents(
        Guid classroomId,
        CancellationToken ct,
        [FromQuery] string? search = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20
    )
    {
        return RunAsync(async teacherId =>
        {
            var result = await _service.GetStudentsAsync(
                teacherId,
                classroomId,
                search,
                page,
                pageSize,
                ct
            );

            return Ok(result);
        });
    }

    [HttpGet("classroom/{classroomId:guid}/{studentId:guid}")]
    public Task<IActionResult> GetDetail(
        Guid classroomId,
        Guid studentId,
        CancellationToken ct
    )
    {
        return RunAsync(async teacherId =>
        {
            var result = await _service.GetDetailAsync(
                teacherId,
                classroomId,
                studentId,
                ct
            );

            return Ok(result);
        });
    }

    [HttpDelete("classroom/{classroomId:guid}/{studentId:guid}")]
    public Task<IActionResult> Remove(
        Guid classroomId,
        Guid studentId,
        CancellationToken ct
    )
    {
        return RunAsync(async teacherId =>
        {
            await _service.RemoveAsync(
                teacherId,
                classroomId,
                studentId,
                ct
            );

            return NoContent();
        });
    }

    private async Task<IActionResult> RunAsync(
        Func<Guid, Task<IActionResult>> action
    )
    {
        var userIdClaim = User.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (
            !Guid.TryParse(userIdClaim, out var teacherId) ||
            teacherId == Guid.Empty
        )
        {
            return Unauthorized();
        }

        try
        {
            return await action(teacherId);
        }
        catch (StudentManagementException ex)
        {
            return StatusCode(
                ex.StatusCode,
                new { message = ex.Message }
            );
        }
    }
}