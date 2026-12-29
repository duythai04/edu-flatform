using System.Security.Claims;
using EduPlatform.Application.DTOs.Attendance;
using EduPlatform.Application.Exceptions;
using EduPlatform.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduPlatform.API.Controllers;

[ApiController]
[Route("api/attendance")]
[Authorize]
public class AttendanceQrController : ControllerBase
{
    private readonly IAttendanceQrService _service;

    public AttendanceQrController(
        IAttendanceQrService service)
    {
        _service = service;
    }

    [Authorize(Roles = "Teacher")]
    [HttpPost("sessions/{id:guid}/qr")]
    public async Task<IActionResult> Generate(
        Guid id,
        [FromBody] IssueAttendanceQrDto dto,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var teacherId))
            return Unauthorized();

        Response.Headers.CacheControl = "no-store";

        return await RunAsync(() =>
            _service.GenerateAsync(
                teacherId,
                id,
                dto,
                ct
            )
        );
    }

    [Authorize(Roles = "Student")]
    [HttpPost("check-in")]
    public async Task<IActionResult> CheckIn(
        [FromBody] CheckInAttendanceDto dto,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var studentId))
            return Unauthorized();

        Response.Headers.CacheControl = "no-store";

        return await RunAsync(() =>
            _service.CheckInAsync(
                studentId,
                dto,
                ct
            )
        );
    }

    private bool TryGetUserId(out Guid userId)
    {
        return Guid.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out userId
        ) && userId != Guid.Empty;
    }

    private async Task<IActionResult> RunAsync<T>(
        Func<Task<T>> operation)
    {
        try
        {
            return Ok(await operation());
        }
        catch (AttendanceException ex)
        {
            var body = new
            {
                message = ex.Message
            };

            return ex.Error switch
            {
                AttendanceError.InvalidInput =>
                    BadRequest(body),

                AttendanceError.NotFound =>
                    NotFound(body),

                AttendanceError.Conflict =>
                    Conflict(body),

                _ => StatusCode(500)
            };
        }
    }
}