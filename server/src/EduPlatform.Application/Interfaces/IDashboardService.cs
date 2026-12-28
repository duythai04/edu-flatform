using EduPlatform.Application.DTOs.Dashboard;

namespace EduPlatform.Application.Interfaces;

public interface IDashboardService
{
    Task<DashboardDto> GetDashboardAsync(
        Guid userId,
        CancellationToken cancellationToken = default
    );
}