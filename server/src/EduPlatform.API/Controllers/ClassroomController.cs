using System.Security.Claims;
using EduPlatform.Infrastructure.Persistence;
using EduPlatform.Domain.Entities;
using EduPlatform.Application.DTOs.Classroom;
using EduPlatform.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EduPlatform.API.Controllers;

[ApiController]
[Route("api/classroom")]
[Authorize]
public class ClassroomController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IClassroomService _classroomService;
    private readonly IStorageService _storage;
    private readonly ILogger<ClassroomController> _logger;

    private const string BannerBucket = "classroom-banners";
    private const long MaxBannerSize = 5 * 1024 * 1024;

    private static readonly Dictionary<string, string> AllowedImages =
        new(StringComparer.OrdinalIgnoreCase)
        {
            [".jpg"] = "image/jpeg",
            [".jpeg"] = "image/jpeg",
            [".png"] = "image/png",
            [".webp"] = "image/webp"
        };

    public ClassroomController(
        AppDbContext context,
        IClassroomService classroomService,
        IStorageService storage,
        ILogger<ClassroomController> logger)
    {
        _context = context;
        _classroomService = classroomService;
        _storage = storage;
        _logger = logger;
    }

    [Authorize(Roles = "Teacher")]
    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] CreateClassroomDto request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Tên lớp học không được để trống.");

        var classroom = new Classroom
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim(),
            Description = request.Description?.Trim() ?? string.Empty,
            Color = request.Color ?? "#243b53",
            BannerUrl = null,
            TeacherId = userId,
            ClassCode = await GenerateJoinCodeAsync(),
            CreateAt = DateTime.UtcNow
        };

        var member = new ClassroomMember
        {
            UserId = userId,
            ClassroomId = classroom.Id,
            Role = "Teacher"
        };

        _context.Classrooms.Add(classroom);
        _context.ClassroomMembers.Add(member);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            classroom.Id,
            classroom.Name,
            classroom.Description,
            classroom.ClassCode,
            classroom.Color,
            classroom.BannerUrl,
            classroom.TeacherId,
            classroom.CreateAt
        });
    }

    [Authorize(Roles = "Student")]
    [HttpPost("join")]
    public async Task<IActionResult> Join(
        [FromBody] JoinClassroomDto request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (string.IsNullOrWhiteSpace(request.Code))
            return BadRequest("Mã lớp học không được để trống.");

        var code = request.Code.Trim().ToUpperInvariant();

        var classroom = await _context.Classrooms
            .FirstOrDefaultAsync(c => c.ClassCode == code);

        if (classroom == null)
            return NotFound("Không tìm thấy lớp học.");

        var existed = await _context.ClassroomMembers
            .AnyAsync(m =>
                m.UserId == userId &&
                m.ClassroomId == classroom.Id
            );

        if (existed)
            return BadRequest("Bạn đã tham gia lớp học này.");

        var member = new ClassroomMember
        {
            UserId = userId,
            ClassroomId = classroom.Id,
            Role = "Student"
        };

        _context.ClassroomMembers.Add(member);

        await _context.SaveChangesAsync();

        return Ok("Tham gia lớp học thành công.");
    }

    [HttpGet("my")]
    public async Task<IActionResult> GetMyClassrooms()
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var result = await _context.Classrooms
            .AsNoTracking()
            .Where(c =>
                c.TeacherId == userId ||
                c.ClassroomMembers.Any(m => m.UserId == userId)
            )
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.Description,
                c.ClassCode,
                c.Color,
                c.BannerUrl,

                Role = c.TeacherId == userId
                    ? "Teacher"
                    : "Member"
            })
            .ToListAsync();

        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetDetails(
        [FromRoute] Guid id)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var classroom = await _classroomService
            .GetClassroomDetailAsync(id, userId);

        if (classroom == null)
        {
            return NotFound(new
            {
                message = "Lớp học không tồn tại hoặc bạn không có quyền truy cập."
            });
        }

        return Ok(classroom);
    }

    [Authorize(Roles = "Teacher")]
    [HttpPost("{id:guid}/banner")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> UploadBanner(
        [FromRoute] Guid id,
        IFormFile file)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var classroom = await _context.Classrooms
            .FirstOrDefaultAsync(c => c.Id == id);

        if (classroom == null)
            return NotFound("Không tìm thấy lớp học.");

        if (classroom.TeacherId != userId)
            return Forbid();

        if (file == null || file.Length == 0)
            return BadRequest("Vui lòng chọn ảnh banner.");

        if (file.Length > MaxBannerSize)
            return BadRequest("Ảnh banner không được vượt quá 5 MB.");

        var extension = Path
            .GetExtension(file.FileName)
            .ToLowerInvariant();

        if (!AllowedImages.TryGetValue(extension, out var contentType))
        {
            return BadRequest(
                "Chỉ hỗ trợ ảnh JPG, JPEG, PNG và WebP."
            );
        }

        if (!await HasValidImageSignatureAsync(file, extension))
            return BadRequest("Nội dung tệp ảnh không hợp lệ.");

        var fileName = $"{id}/{Guid.NewGuid():N}{extension}";
        var oldBannerUrl = classroom.BannerUrl;

        string? newBannerUrl = null;

        try
        {
            await using var stream = file.OpenReadStream();

            newBannerUrl = await _storage.UploadAsync(
                BannerBucket,
                fileName,
                stream,
                contentType
            );

            classroom.BannerUrl = newBannerUrl;

            await _context.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Failed to update banner for classroom {ClassroomId}",
                id
            );

            if (!string.IsNullOrWhiteSpace(newBannerUrl))
                await TryDeleteBannerAsync(newBannerUrl);

            return StatusCode(500, new
            {
                message = "Không thể cập nhật ảnh banner. Vui lòng thử lại."
            });
        }

        if (!string.IsNullOrWhiteSpace(oldBannerUrl))
            await TryDeleteBannerAsync(oldBannerUrl);

        return Ok(new
        {
            classroom.Id,
            classroom.BannerUrl,
            message = "Cập nhật ảnh banner thành công."
        });
    }

    [Authorize(Roles = "Teacher")]
    [HttpDelete("{id:guid}/banner")]
    public async Task<IActionResult> DeleteBanner(
        [FromRoute] Guid id)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var classroom = await _context.Classrooms
            .FirstOrDefaultAsync(c => c.Id == id);

        if (classroom == null)
            return NotFound("Không tìm thấy lớp học.");

        if (classroom.TeacherId != userId)
            return Forbid();

        var oldBannerUrl = classroom.BannerUrl;

        classroom.BannerUrl = null;

        await _context.SaveChangesAsync();

        if (!string.IsNullOrWhiteSpace(oldBannerUrl))
            await TryDeleteBannerAsync(oldBannerUrl);

        return Ok(new
        {
            classroom.Id,
            classroom.BannerUrl,
            message = "Đã khôi phục ảnh banner mặc định."
        });
    }

    private bool TryGetUserId(out Guid userId)
    {
        return Guid.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out userId
        );
    }

    private async Task<string> GenerateJoinCodeAsync()
    {
        string code;

        do
        {
            code = Guid.NewGuid()
                .ToString("N")[..6]
                .ToUpperInvariant();
        }
        while (
            await _context.Classrooms
                .AnyAsync(c => c.ClassCode == code)
        );

        return code;
    }

    private async Task TryDeleteBannerAsync(string url)
    {
        try
        {
            await _storage.DeleteAsync(BannerBucket, url);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(
                ex,
                "Failed to delete old classroom banner"
            );
        }
    }

    private static async Task<bool> HasValidImageSignatureAsync(
        IFormFile file,
        string extension)
    {
        if (file.Length < 12)
            return false;

        var header = new byte[12];

        await using var stream = file.OpenReadStream();

        await stream.ReadExactlyAsync(header);

        return extension switch
        {
            ".jpg" or ".jpeg" =>
                header[0] == 0xFF &&
                header[1] == 0xD8 &&
                header[2] == 0xFF,

            ".png" =>
                header[0] == 0x89 &&
                header[1] == 0x50 &&
                header[2] == 0x4E &&
                header[3] == 0x47 &&
                header[4] == 0x0D &&
                header[5] == 0x0A &&
                header[6] == 0x1A &&
                header[7] == 0x0A,

            ".webp" =>
                header[0] == 0x52 &&
                header[1] == 0x49 &&
                header[2] == 0x46 &&
                header[3] == 0x46 &&
                header[8] == 0x57 &&
                header[9] == 0x45 &&
                header[10] == 0x42 &&
                header[11] == 0x50,

            _ => false
        };
    }
}