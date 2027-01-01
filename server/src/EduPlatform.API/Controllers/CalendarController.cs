using System.Security.Claims;
using EduPlatform.Application.DTOs.Calendar;
using EduPlatform.Application.Exceptions;
using EduPlatform.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduPlatform.API.Controllers;

[ApiController]
[Authorize]
[Route("api/calendar")]
public class CalendarController : ControllerBase
{
    private readonly ICalendarService _calendarService;

    public CalendarController(
        ICalendarService calendarService
    )
    {
        _calendarService = calendarService;
    }

    // lấy lịch học
    [HttpGet]
    public async Task<IActionResult> GetCalendar(
        [FromQuery] DateTimeOffset? from,
        [FromQuery] DateTimeOffset? to,
        CancellationToken ct
    )
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        if (from is null || to is null)
        {
            return BadRequest(new
            {
                message = "Vui lòng cung cấp khoảng thời gian."
            });
        }

        return await ExecuteAsync(async () =>
        {
            var result = await _calendarService.GetAsync(
                userId,
                from.Value,
                to.Value,
                ct
            );

            return Ok(result);
        });
    }

    // tạo lịch học
    [HttpPost]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> CreateSchedule(
        [FromBody] SaveScheduleDto dto,
        CancellationToken ct
    )
    {
        if (!TryGetUserId(out var teacherId))
        {
            return Unauthorized();
        }

        return await ExecuteAsync(async () =>
        {
            var id = await _calendarService.CreateAsync(
                teacherId,
                dto,
                ct
            );

            return StatusCode(201, new
            {
                id,
                message = "Tạo lịch học thành công."
            });
        });
    }

    // cập nhật lịch học
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> UpdateSchedule(
        Guid id,
        [FromBody] SaveScheduleDto dto,
        CancellationToken ct
    )
    {
        if (!TryGetUserId(out var teacherId))
        {
            return Unauthorized();
        }

        return await ExecuteAsync(async () =>
        {
            await _calendarService.UpdateAsync(
                teacherId,
                id,
                dto,
                ct
            );

            return NoContent();
        });
    }

    // xóa lịch học
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Teacher")]
    public async Task<IActionResult> DeleteSchedule(
        Guid id,
        CancellationToken ct
    )
    {
        if (!TryGetUserId(out var teacherId))
        {
            return Unauthorized();
        }

        return await ExecuteAsync(async () =>
        {
            await _calendarService.DeleteAsync(
                teacherId,
                id,
                ct
            );

            return NoContent();
        });
    }

    private bool TryGetUserId(out Guid userId)
    {
        return Guid.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out userId
        ) && userId != Guid.Empty;
    }

    private async Task<IActionResult> ExecuteAsync(
        Func<Task<IActionResult>> action
    )
    {
        try
        {
            return await action();
        }
        catch (CalendarException ex)
        {
            return StatusCode(ex.StatusCode, new
            {
                message = ex.Message
            });
        }
    }
}