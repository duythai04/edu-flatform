
using EduPlatform.Application.DTOs.Attendance;
using EduPlatform.Application.Exceptions;
using EduPlatform.Application.Interfaces;
using EduPlatform.Domain.Entities;
using EduPlatform.Domain.Enums;
using EduPlatform.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace EduPlatform.Infrastructure.Services;

public class AttendanceService : IAttendanceService
{
    private readonly AppDbContext _context;

    public AttendanceService(AppDbContext context)
    {
        _context = context;
    }

    // tạo phiên điểm danh
    public async Task<AttendanceSessionDetailDto> CreateAsync(
        Guid teacherId,
        CreateAttendanceSessionDto dto,
        CancellationToken ct = default)
    {
        var title = dto.Title?.Trim() ?? string.Empty;

        if (dto.ClassroomId == Guid.Empty ||
            title.Length is < 1 or > 150)
        {
            throw Invalid(
                "Vui lòng nhập lớp học và tiêu đề hợp lệ (tối đa 150 ký tự)."
            );
        }

        await EnsureClassroomOwnerAsync(
            teacherId,
            dto.ClassroomId,
            ct
        );

        var studentIds = await _context.ClassroomMembers
            .AsNoTracking()
            .Where(m =>
                m.ClassroomId == dto.ClassroomId &&
                !m.IsDeleted &&
                !m.User.IsDeleted &&
                m.User.Role == Role.Student &&
                m.UserId != teacherId
            )
            .Select(m => m.UserId)
            .Distinct()
            .ToListAsync(ct);

        if (studentIds.Count == 0)
        {
            throw Conflict(
                "Lớp chưa có học sinh để điểm danh."
            );
        }

        var now = DateTime.UtcNow;

        var session = new AttendanceSession
        {
            ClassroomId = dto.ClassroomId,
            CreatedById = teacherId,
            Title = title,
            OpenedAtUtc = now,
            CreateAt = now
        };

        foreach (var studentId in studentIds)
        {
            session.Records.Add(new AttendanceRecord
            {
                AttendanceSessionId = session.Id,
                StudentId = studentId,
                Status = AttendanceStatus.Unmarked,
                CreateAt = now
            });
        }

        _context.AttendanceSessions.Add(session);

        await _context.SaveChangesAsync(ct);

        return await GetDetailAsync(
            teacherId,
            session.Id,
            ct
        );
    }

    // lấy danh sách phiên theo lớp
    public async Task<AttendancePageDto<AttendanceSessionSummaryDto>>
        GetByClassroomAsync(
            Guid teacherId,
            Guid classroomId,
            int page,
            int pageSize,
            CancellationToken ct = default)
    {
        ValidatePagination(page, pageSize);

        await EnsureClassroomOwnerAsync(
            teacherId,
            classroomId,
            ct
        );

        var query = OwnedSessions(teacherId)
            .AsNoTracking()
            .Where(s => s.ClassroomId == classroomId);

        var total = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(s => s.OpenedAtUtc)
            .ThenByDescending(s => s.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(s => new AttendanceSessionSummaryDto
            {
                Id = s.Id,
                ClassroomId = s.ClassroomId,
                ClassroomName = s.Classroom.Name,
                Title = s.Title,
                OpenedAtUtc = s.OpenedAtUtc,
                ClosedAtUtc = s.ClosedAtUtc,

                TotalStudents = s.Records.Count(r =>
                    !r.IsDeleted),

                UnmarkedCount = s.Records.Count(r =>
                    !r.IsDeleted &&
                    r.Status == AttendanceStatus.Unmarked),

                PresentCount = s.Records.Count(r =>
                    !r.IsDeleted &&
                    r.Status == AttendanceStatus.Present),

                LateCount = s.Records.Count(r =>
                    !r.IsDeleted &&
                    r.Status == AttendanceStatus.Late),

                AbsentCount = s.Records.Count(r =>
                    !r.IsDeleted &&
                    r.Status == AttendanceStatus.Absent),

                ExcusedCount = s.Records.Count(r =>
                    !r.IsDeleted &&
                    r.Status == AttendanceStatus.Excused)
            })
            .ToListAsync(ct);

        foreach (var item in items)
        {
            NormalizeDates(item);
        }

        return new AttendancePageDto<AttendanceSessionSummaryDto>
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalCount = total
        };
    }

    // chi tiết phiên điểm danh
    public async Task<AttendanceSessionDetailDto> GetDetailAsync(
        Guid teacherId,
        Guid sessionId,
        CancellationToken ct = default)
    {
        var detail = await OwnedSessions(teacherId)
            .AsNoTracking()
            .Where(s => s.Id == sessionId)
            .Select(s => new AttendanceSessionDetailDto
            {
                Id = s.Id,
                ClassroomId = s.ClassroomId,
                ClassroomName = s.Classroom.Name,
                Title = s.Title,
                OpenedAtUtc = s.OpenedAtUtc,
                ClosedAtUtc = s.ClosedAtUtc
            })
            .SingleOrDefaultAsync(ct);

        if (detail == null)
        {
            throw NotFound(
                "Không tìm thấy phiên điểm danh hoặc bạn không có quyền truy cập."
            );
        }

        detail.Records = await _context.AttendanceRecords
            .AsNoTracking()
            .Where(r =>
                r.AttendanceSessionId == sessionId &&
                !r.IsDeleted &&
                r.AttendanceSession.Classroom.TeacherId == teacherId &&
                !r.AttendanceSession.IsDeleted &&
                !r.AttendanceSession.Classroom.IsDeleted
            )
            .OrderBy(r => r.Student.FullName)
            .ThenBy(r => r.StudentId)
            .Select(r => new AttendanceRecordDto
            {
                Id = r.Id,
                StudentId = r.StudentId,
                StudentName = r.Student.FullName,
                Status = r.Status,
                MarkedAtUtc = r.MarkedAtUtc,
                Note = r.Note
            })
            .ToListAsync(ct);

        NormalizeDates(detail);

        foreach (var record in detail.Records)
        {
            record.MarkedAtUtc = AsUtc(record.MarkedAtUtc);
        }

        detail.TotalStudents = detail.Records.Count;

        detail.UnmarkedCount = detail.Records.Count(r =>
            r.Status == AttendanceStatus.Unmarked);

        detail.PresentCount = detail.Records.Count(r =>
            r.Status == AttendanceStatus.Present);

        detail.LateCount = detail.Records.Count(r =>
            r.Status == AttendanceStatus.Late);

        detail.AbsentCount = detail.Records.Count(r =>
            r.Status == AttendanceStatus.Absent);

        detail.ExcusedCount = detail.Records.Count(r =>
            r.Status == AttendanceStatus.Excused);

        return detail;
    }

    // điểm danh hàng loạt
    public async Task<AttendanceSessionDetailDto> UpdateRecordsAsync(
        Guid teacherId,
        Guid sessionId,
        UpdateAttendanceRecordsDto dto,
        CancellationToken ct = default)
    {
        if (dto.Records == null ||
            dto.Records.Count is < 1 or > 500)
        {
            throw Invalid(
                "Cần ít nhất 1 và tối đa 500 bản ghi mỗi lần cập nhật."
            );
        }

        var studentIds = new HashSet<Guid>();

        foreach (var item in dto.Records)
        {
            if (item == null ||
                item.StudentId == Guid.Empty ||
                !item.Status.HasValue ||
                !Enum.IsDefined(item.Status.Value) ||
                (item.Note?.Length ?? 0) > 500)
            {
                throw Invalid(
                    "Dữ liệu điểm danh không hợp lệ."
                );
            }

            if (!studentIds.Add(item.StudentId))
            {
                throw Invalid(
                    "Danh sách chứa học sinh trùng lặp."
                );
            }
        }

        var ids = studentIds.ToArray();
        var now = DateTime.UtcNow;

        var strategy = _context.Database
            .CreateExecutionStrategy();

        await strategy.ExecuteAsync(async () =>
        {
            _context.ChangeTracker.Clear();

            await using var transaction =
                await _context.Database.BeginTransactionAsync(ct);

            await GuardOpenSessionAsync(
                teacherId,
                sessionId,
                now,
                false,
                ct
            );

            var records = await _context.AttendanceRecords
                .Where(r =>
                    r.AttendanceSessionId == sessionId &&
                    !r.IsDeleted &&
                    ids.Contains(r.StudentId)
                )
                .ToListAsync(ct);

            if (records.Count != ids.Length)
            {
                throw Invalid(
                    "Có học sinh không thuộc danh sách điểm danh của phiên này."
                );
            }

            var recordMap = records.ToDictionary(
                r => r.StudentId
            );

            foreach (var item in dto.Records)
            {
                var record = recordMap[item.StudentId];

                var status = item.Status!.Value;

                record.Status = status;

                record.Note = string.IsNullOrWhiteSpace(item.Note)
                    ? null
                    : item.Note.Trim();

                record.MarkedAtUtc =
                    status == AttendanceStatus.Unmarked
                        ? null
                        : now;

                record.MarkedById =
                    status == AttendanceStatus.Unmarked
                        ? null
                        : teacherId;

                record.UpdateAt = now;
            }

            await _context.SaveChangesAsync(ct);

            await transaction.CommitAsync(ct);
        });

        return await GetDetailAsync(
            teacherId,
            sessionId,
            ct
        );
    }

    // đóng phiên điểm danh
    public async Task<AttendanceSessionDetailDto> CloseAsync(
        Guid teacherId,
        Guid sessionId,
        CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;

        var strategy = _context.Database
            .CreateExecutionStrategy();

        await strategy.ExecuteAsync(async () =>
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(ct);

            await GuardOpenSessionAsync(
                teacherId,
                sessionId,
                now,
                true,
                ct
            );

            await _context.AttendanceRecords
                .Where(r =>
                    r.AttendanceSessionId == sessionId &&
                    !r.IsDeleted &&
                    r.Status == AttendanceStatus.Unmarked
                )
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(
                        r => r.Status,
                        AttendanceStatus.Absent
                    )
                    .SetProperty(
                        r => r.MarkedAtUtc,
                        (DateTime?)now
                    )
                    .SetProperty(
                        r => r.MarkedById,
                        (Guid?)teacherId
                    )
                    .SetProperty(
                        r => r.UpdateAt,
                        (DateTime?)now
                    ),
                    ct
                );

            await transaction.CommitAsync(ct);
        });

        return await GetDetailAsync(
            teacherId,
            sessionId,
            ct
        );
    }

    // lịch sử điểm danh của học sinh
    public async Task<AttendancePageDto<MyAttendanceDto>>
        GetMyHistoryAsync(
            Guid studentId,
            int page,
            int pageSize,
            CancellationToken ct = default)
    {
        ValidatePagination(page, pageSize);

        var query = _context.AttendanceRecords
            .AsNoTracking()
            .Where(r =>
                r.StudentId == studentId &&
                !r.IsDeleted &&
                !r.Student.IsDeleted &&
                !r.AttendanceSession.IsDeleted &&
                !r.AttendanceSession.Classroom.IsDeleted
            );

        var total = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(r =>
                r.AttendanceSession.OpenedAtUtc)
            .ThenByDescending(r => r.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new MyAttendanceDto
            {
                SessionId = r.AttendanceSessionId,

                ClassroomId = r.AttendanceSession.ClassroomId,

                ClassroomName = r.AttendanceSession.Classroom.Name,

                Title = r.AttendanceSession.Title,

                OpenedAtUtc = r.AttendanceSession.OpenedAtUtc,

                ClosedAtUtc = r.AttendanceSession.ClosedAtUtc,

                Status = r.Status,

                MarkedAtUtc = r.MarkedAtUtc,

                Note = r.Note
            })
            .ToListAsync(ct);

        foreach (var item in items)
        {
            item.OpenedAtUtc = AsUtc(item.OpenedAtUtc);
            item.ClosedAtUtc = AsUtc(item.ClosedAtUtc);
            item.MarkedAtUtc = AsUtc(item.MarkedAtUtc);
        }

        return new AttendancePageDto<MyAttendanceDto>
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalCount = total
        };
    }

    // kiểm tra quyền quản lý phiên
    private IQueryable<AttendanceSession> OwnedSessions(
        Guid teacherId)
    {
        return _context.AttendanceSessions.Where(s =>
            !s.IsDeleted &&
            !s.Classroom.IsDeleted &&
            s.Classroom.TeacherId == teacherId
        );
    }

    private async Task EnsureClassroomOwnerAsync(
        Guid teacherId,
        Guid classroomId,
        CancellationToken ct)
    {
        var exists = await _context.Classrooms.AnyAsync(c =>
            c.Id == classroomId &&
            !c.IsDeleted &&
            c.TeacherId == teacherId,
            ct
        );

        if (!exists)
        {
            throw NotFound(
                "Không tìm thấy lớp học hoặc bạn không có quyền truy cập."
            );
        }
    }

    // tuần tự hóa cập nhật và đóng phiên
    private async Task GuardOpenSessionAsync(
    Guid teacherId,
    Guid sessionId,
    DateTime now,
    bool close,
    CancellationToken ct)
    {
        var query = _context.AttendanceSessions
            .Where(s =>
                s.Id == sessionId &&
                !s.IsDeleted &&
                s.ClosedAtUtc == null &&

                _context.Classrooms.Any(c =>
                    c.Id == s.ClassroomId &&
                    !c.IsDeleted &&
                    c.TeacherId == teacherId
                )
            );

        var affected = close
            ? await query.ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.ClosedAtUtc, (DateTime?)now)
                .SetProperty(s => s.QrTokenHash, (string?)null)
                .SetProperty(s => s.QrExpiresAtUtc, (DateTime?)null)
                .SetProperty(s => s.UpdateAt, (DateTime?)now),
                ct
            )
            : await query.ExecuteUpdateAsync(setters => setters
                .SetProperty(s => s.UpdateAt, (DateTime?)now),
                ct
            );

        if (affected > 0)
            return;

        if (!await OwnedSessions(teacherId)
            .AnyAsync(s => s.Id == sessionId, ct))
        {
            throw NotFound(
                "Không tìm thấy phiên điểm danh hoặc bạn không có quyền truy cập."
            );
        }

        throw Conflict("Phiên điểm danh đã đóng.");
    }

    private static void ValidatePagination(
        int page,
        int pageSize)
    {
        if (page < 1 ||
            pageSize is < 1 or > 100 ||
            (long)(page - 1) * pageSize > int.MaxValue)
        {
            throw Invalid(
                "Thông tin phân trang không hợp lệ."
            );
        }
    }

    private static void NormalizeDates(
        AttendanceSessionSummaryDto dto)
    {
        dto.OpenedAtUtc = AsUtc(dto.OpenedAtUtc);
        dto.ClosedAtUtc = AsUtc(dto.ClosedAtUtc);
    }

    private static DateTime AsUtc(DateTime value)
    {
        return DateTime.SpecifyKind(
            value,
            DateTimeKind.Utc
        );
    }

    private static DateTime? AsUtc(DateTime? value)
    {
        return value.HasValue
            ? AsUtc(value.Value)
            : null;
    }

    private static AttendanceException Invalid(string message)
    {
        return new AttendanceException(
            AttendanceError.InvalidInput,
            message
        );
    }

    private static AttendanceException NotFound(string message)
    {
        return new AttendanceException(
            AttendanceError.NotFound,
            message
        );
    }

    private static AttendanceException Conflict(string message)
    {
        return new AttendanceException(
            AttendanceError.Conflict,
            message
        );
    }
}