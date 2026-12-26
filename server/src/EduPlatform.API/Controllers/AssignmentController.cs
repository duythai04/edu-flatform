using EduPlatform.Application.DTOs.Assignment;
using EduPlatform.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EduPlatform.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AssignmentController : ControllerBase
{
    private readonly IAssignmentService _service;
    private readonly IStorageService _storage;

    private const string Bucket = "assignments";
    private const long MaxFileSize = 10 * 1024 * 1024;

    public AssignmentController(
        IAssignmentService service,
        IStorageService storage)
    {
        _service = service;
        _storage = storage;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var result = await _service.GetAllAsync();

        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] CreateAssignmentDto dto)
    {
        if (!IsTeacher())
            return Forbid();

        var result = await _service.CreateAsync(dto);

        return Ok(result);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(
        [FromRoute] Guid id,
        [FromBody] UpdateAssignmentDto dto)
    {
        if (!IsTeacher())
            return Forbid();

        if (id == Guid.Empty)
            return BadRequest("ID bài tập không hợp lệ.");

        var existing = await _service.GetByIdAsync(id);

        if (existing == null)
            return NotFound("Không tìm thấy bài tập.");

        await _service.UpdateAsync(id, dto);

        var result = await _service.GetByIdAsync(id);

        return Ok(result);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(
        [FromRoute] Guid id)
    {
        if (!IsTeacher())
            return Forbid();

        var existing = await _service.GetByIdAsync(id);

        if (existing == null)
            return NotFound("Không tìm thấy bài tập.");

        foreach (var file in existing.Files)
        {
            await _storage.DeleteAsync(
                Bucket,
                file.FileUrl
            );
        }

        await _service.DeleteAsync(id);

        return NoContent();
    }

    [HttpGet("{id:guid}/detail")]
    public async Task<IActionResult> GetAssignmentDetail(
        [FromRoute] Guid id)
    {
        var userIdClaim = User.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        var role = User.FindFirstValue(
            ClaimTypes.Role
        );

        if (!Guid.TryParse(userIdClaim, out var userId))
            return Unauthorized();

        if (string.IsNullOrWhiteSpace(role))
            return Unauthorized();

        var result = await _service.GetDetailAsync(
            id,
            userId,
            role
        );

        if (result == null)
            return NotFound("Không tìm thấy bài tập.");

        return Ok(result);
    }

    [HttpPost("{id:guid}/files")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadAssignmentFile(
    [FromRoute] Guid id,
    IFormFile file)
    {
        if (!IsTeacher())
            return Forbid();

        if (file == null || file.Length == 0)
            return BadRequest("Tệp không được để trống.");

        if (file.Length > MaxFileSize)
            return BadRequest("Tệp vượt quá giới hạn 10 MB.");

        var assignment = await _service.GetByIdAsync(id);

        if (assignment == null)
            return NotFound("Không tìm thấy bài tập.");

        var originalName = Path.GetFileName(file.FileName);

        if (string.IsNullOrWhiteSpace(originalName))
            return BadRequest("Tên tệp không hợp lệ.");

        var extension = Path
            .GetExtension(originalName)
            .ToLowerInvariant();

        var safeFileName =
            $"{id}/{Guid.NewGuid():N}{extension}";

        var contentType =
            string.IsNullOrWhiteSpace(file.ContentType)
                ? "application/octet-stream"
                : file.ContentType;

        await using var stream = file.OpenReadStream();

        var publicUrl = await _storage.UploadAsync(
            Bucket,
            safeFileName,
            stream,
            contentType
        );

        await _service.SaveAssignmentFileAsync(
            id,
            publicUrl,
            originalName,
            file.Length
        );

        return Ok(new
        {
            url = publicUrl,
            fileName = originalName,
            fileSize = file.Length
        });
    }

    [HttpDelete("{id:guid}/files/{fileId:guid}")]
    public async Task<IActionResult> DeleteAssignmentFile(
        [FromRoute] Guid id,
        [FromRoute] Guid fileId)
    {
        if (!IsTeacher())
            return Forbid();

        var assignment = await _service.GetByIdAsync(id);

        if (assignment == null)
            return NotFound("Không tìm thấy bài tập.");

        var file = assignment.Files
            .FirstOrDefault(item => item.Id == fileId);

        if (file == null)
            return NotFound("Không tìm thấy tài liệu trong bài tập.");

        await _storage.DeleteAsync(
            Bucket,
            file.FileUrl
        );

        await _service.DeleteAssignmentFileAsync(fileId);

        return NoContent();
    }

    [HttpGet("class/{classId:guid}/upcoming")]
    public async Task<IActionResult> GetUpcomingByClass(
        [FromRoute] Guid classId)
    {
        var result = await _service.GetUpcomingByClassAsync(
            classId
        );

        return Ok(result);
    }

    private bool IsTeacher()
    {
        var role = User.FindFirstValue(ClaimTypes.Role);

        return string.Equals(
            role,
            "Teacher",
            StringComparison.OrdinalIgnoreCase
        );
    }
}