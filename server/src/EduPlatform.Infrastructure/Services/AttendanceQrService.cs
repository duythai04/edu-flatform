using System.Security.Cryptography;
using System.Text;
using EduPlatform.Application.DTOs.Attendance;
using EduPlatform.Application.Exceptions;
using EduPlatform.Application.Interfaces;
using EduPlatform.Domain.Enums;
using EduPlatform.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace EduPlatform.Infrastructure.Services;

public class AttendanceQrService : IAttendanceQrService
{
    private readonly AppDbContext _context;

    public AttendanceQrService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<AttendanceQrDto> GenerateAsync(
        Guid teacherId,
        Guid sessionId,
        IssueAttendanceQrDto dto,
        CancellationToken ct = default)
    {
        if (dto.ExpiresInSeconds is < 30 or > 300)
        {
            throw new AttendanceException(
                AttendanceError.InvalidInput,
                "Thời hạn QR phải từ 30 đến 300 giây."
            );
        }

        var code = Convert
            .ToHexString(RandomNumberGenerator.GetBytes(32))
            .ToLowerInvariant();

        var hash = HashCodeValue(code);

        var now = DateTime.UtcNow;

        var expires = now.AddSeconds(dto.ExpiresInSeconds);

        var owned = _context.AttendanceSessions
            .Where(s =>
                s.Id == sessionId &&
                !s.IsDeleted &&
                _context.Classrooms.Any(c =>
                    c.Id == s.ClassroomId &&
                    !c.IsDeleted &&
                    c.TeacherId == teacherId
                )
            );

        var affected = await owned
            .Where(s => s.ClosedAtUtc == null)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.QrTokenHash, hash)
                .SetProperty(s => s.QrExpiresAtUtc, (DateTime?)expires)
                .SetProperty(s => s.UpdateAt, (DateTime?)now),
                ct
            );

        if (affected == 0)
        {
            if (!await owned.AnyAsync(ct))
            {
                throw new AttendanceException(
                    AttendanceError.NotFound,
                    "Không tìm thấy phiên điểm danh hoặc bạn không có quyền truy cập."
                );
            }

            throw new AttendanceException(
                AttendanceError.Conflict,
                "Phiên điểm danh đã đóng."
            );
        }

        return new AttendanceQrDto
        {
            SessionId = sessionId,
            Code = code,
            ExpiresAtUtc = expires
        };
    }

    public async Task<AttendanceCheckInResultDto> CheckInAsync(
        Guid studentId,
        CheckInAttendanceDto dto,
        CancellationToken ct = default)
    {
        var code = dto.Code?.Trim() ?? string.Empty;

        if (
            dto.SessionId == Guid.Empty ||
            code.Length != 64 ||
            !code.All(Uri.IsHexDigit)
        )
        {
            throw new AttendanceException(
                AttendanceError.InvalidInput,
                "Mã QR không hợp lệ."
            );
        }

        var hash = HashCodeValue(code.ToLowerInvariant());

        var strategy = _context.Database.CreateExecutionStrategy();

        return await strategy.ExecuteAsync(async () =>
        {
            var now = DateTime.UtcNow;

            await using var transaction =
                await _context.Database.BeginTransactionAsync(ct);

            var affected = await _context.AttendanceSessions
                .Where(s =>
                    s.Id == dto.SessionId &&
                    !s.IsDeleted &&
                    s.ClosedAtUtc == null &&
                    s.QrTokenHash == hash &&
                    s.QrExpiresAtUtc.HasValue &&
                    s.QrExpiresAtUtc.Value > now &&

                    _context.Classrooms.Any(c =>
                        c.Id == s.ClassroomId &&
                        !c.IsDeleted
                    ) &&

                    _context.ClassroomMembers.Any(m =>
                        m.ClassroomId == s.ClassroomId &&
                        m.UserId == studentId &&
                        !m.IsDeleted &&
                        !m.User.IsDeleted &&
                        m.User.Role == Role.Student
                    ) &&

                    _context.AttendanceRecords.Any(r =>
                        r.AttendanceSessionId == s.Id &&
                        r.StudentId == studentId &&
                        !r.IsDeleted
                    )
                )
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(s => s.UpdateAt, (DateTime?)now),
                    ct
                );

            if (affected == 0)
            {
                throw new AttendanceException(
                    AttendanceError.NotFound,
                    "Mã QR không hợp lệ, đã hết hạn, phiên đã đóng hoặc bạn không thuộc phiên này."
                );
            }

            var record = await _context.AttendanceRecords
                .AsNoTracking()
                .Where(r =>
                    r.AttendanceSessionId == dto.SessionId &&
                    r.StudentId == studentId &&
                    !r.IsDeleted
                )
                .Select(r => new
                {
                    r.Id,
                    r.Status,
                    r.MarkedAtUtc,
                    r.AttendanceSession.QrExpiresAtUtc,
                    r.AttendanceSession.Title,

                    ClassroomName =
                        r.AttendanceSession.Classroom.Name
                })
                .SingleAsync(ct);

            now = DateTime.UtcNow;

            if (
                !record.QrExpiresAtUtc.HasValue ||
                record.QrExpiresAtUtc.Value <= now
            )
            {
                throw new AttendanceException(
                    AttendanceError.NotFound,
                    "Mã QR đã hết hạn."
                );
            }

            if (
                record.Status == AttendanceStatus.Present ||
                record.Status == AttendanceStatus.Late
            )
            {
                await transaction.CommitAsync(ct);

                return new AttendanceCheckInResultDto
                {
                    SessionId = dto.SessionId,
                    Title = record.Title,
                    ClassroomName = record.ClassroomName,
                    Status = record.Status,

                    MarkedAtUtc = record.MarkedAtUtc.HasValue
                        ? DateTime.SpecifyKind(
                            record.MarkedAtUtc.Value,
                            DateTimeKind.Utc
                        )
                        : null,

                    AlreadyCheckedIn = true
                };
            }

            if (record.Status != AttendanceStatus.Unmarked)
            {
                throw new AttendanceException(
                    AttendanceError.Conflict,
                    "Giáo viên đã ghi nhận trạng thái khác. Vui lòng liên hệ giáo viên."
                );
            }

            var changed = await _context.AttendanceRecords
                .Where(r =>
                    r.Id == record.Id &&
                    !r.IsDeleted &&
                    r.Status == AttendanceStatus.Unmarked
                )
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(
                        r => r.Status,
                        AttendanceStatus.Present
                    )
                    .SetProperty(
                        r => r.MarkedAtUtc,
                        (DateTime?)now
                    )
                    .SetProperty(
                        r => r.MarkedById,
                        (Guid?)studentId
                    )
                    .SetProperty(
                        r => r.UpdateAt,
                        (DateTime?)now
                    ),
                    ct
                );

            if (changed != 1)
            {
                throw new AttendanceException(
                    AttendanceError.Conflict,
                    "Kết quả điểm danh đã thay đổi. Vui lòng thử lại."
                );
            }

            await transaction.CommitAsync(ct);

            return new AttendanceCheckInResultDto
            {
                SessionId = dto.SessionId,
                Title = record.Title,
                ClassroomName = record.ClassroomName,
                Status = AttendanceStatus.Present,
                MarkedAtUtc = now,
                AlreadyCheckedIn = false
            };
        });
    }

    private static string HashCodeValue(string code)
    {
        return Convert.ToHexString(
            SHA256.HashData(
                Encoding.UTF8.GetBytes(code)
            )
        );
    }
}