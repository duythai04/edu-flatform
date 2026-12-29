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
public class AttendanceController : ControllerBase
{
    private readonly IAttendanceService _service;

    public AttendanceController(IAttendanceService service)
    {
        _service = service;
    }

    [Authorize(Roles = "Teacher")]
    [HttpPost("sessions")]
    public async Task<IActionResult> Create(
        [FromBody] CreateAttendanceSessionDto dto,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var teacherId))
        {
            return Unauthorized();
        }

        return await RunAsync(
            () => _service.CreateAsync(
                teacherId,
                dto,
                ct
            ),
            result => CreatedAtAction(
                nameof(GetSession),
                new { id = result.Id },
                result
            )
        );
    }

    [Authorize(Roles = "Teacher")]
    [HttpGet("classroom/{classroomId:guid}")]
    public async Task<IActionResult> GetByClassroom(
        Guid classroomId,
        CancellationToken ct,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        if (!TryGetUserId(out var teacherId))
        {
            return Unauthorized();
        }

        return await RunAsync(() =>
            _service.GetByClassroomAsync(
                teacherId,
                classroomId,
                page,
                pageSize,
                ct
            )
        );
    }

    [Authorize(Roles = "Teacher")]
    [HttpGet("sessions/{id:guid}")]
    public async Task<IActionResult> GetSession(
        Guid id,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var teacherId))
        {
            return Unauthorized();
        }

        return await RunAsync(() =>
            _service.GetDetailAsync(
                teacherId,
                id,
                ct
            )
        );
    }

    [Authorize(Roles = "Teacher")]
    [HttpPut("sessions/{id:guid}/records")]
    public async Task<IActionResult> UpdateRecords(
        Guid id,
        [FromBody] UpdateAttendanceRecordsDto dto,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var teacherId))
        {
            return Unauthorized();
        }

        return await RunAsync(() =>
            _service.UpdateRecordsAsync(
                teacherId,
                id,
                dto,
                ct
            )
        );
    }

    [Authorize(Roles = "Teacher")]
    [HttpPost("sessions/{id:guid}/close")]
    public async Task<IActionResult> Close(
        Guid id,
        CancellationToken ct)
    {
        if (!TryGetUserId(out var teacherId))
        {
            return Unauthorized();
        }

        return await RunAsync(() =>
            _service.CloseAsync(
                teacherId,
                id,
                ct
            )
        );
    }

    [Authorize(Roles = "Student")]
    [HttpGet("my")]
    public async Task<IActionResult> GetMyHistory(
        CancellationToken ct,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        if (!TryGetUserId(out var studentId))
        {
            return Unauthorized();
        }

        return await RunAsync(() =>
            _service.GetMyHistoryAsync(
                studentId,
                page,
                pageSize,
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
        Func<Task<T>> operation,
        Func<T, IActionResult>? onSuccess = null)
    {
        try
        {
            var result = await operation();

            return onSuccess == null
                ? Ok(result)
                : onSuccess(result);
        }
        catch (AttendanceException ex)
        {
            var body = new
            {
                message = ex.Message
            };

            return ex.Error switch
            {
                AttendanceError.InvalidInput => BadRequest(body),

                AttendanceError.NotFound => NotFound(body),

                AttendanceError.Conflict => Conflict(body),

                _ => StatusCode(500)
            };
        }
    }
}