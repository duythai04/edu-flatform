using System.Security.Claims;
using EduPlatform.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EduPlatform.API.Controllers;

[ApiController]
[Authorize(Roles = "Teacher,Student")]
[Route("api/classroom/{classroomId:guid}/people")]
public class ClassroomPeopleController : ControllerBase
{
    private readonly IClassroomPeopleService _service;

    public ClassroomPeopleController(
        IClassroomPeopleService service
    )
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Get(
        Guid classroomId,
        CancellationToken ct,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50
    )
    {
        if (
            !Guid.TryParse(
                User.FindFirstValue(ClaimTypes.NameIdentifier),
                out var userId
            ) ||
            userId == Guid.Empty
        )
        {
            return Unauthorized();
        }

        if (
            page < 1 ||
            page > 100000 ||
            pageSize < 1 ||
            pageSize > 100
        )
        {
            return BadRequest(new
            {
                message = "Tham số phân trang không hợp lệ."
            });
        }

        var result = await _service.GetAsync(
            userId,
            classroomId,
            page,
            pageSize,
            ct
        );

        if (result is null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy lớp hoặc bạn không có quyền truy cập."
            });
        }

        return Ok(result);
    }
}