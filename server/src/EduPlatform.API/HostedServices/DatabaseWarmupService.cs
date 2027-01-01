using System.Diagnostics;
using EduPlatform.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace EduPlatform.API.HostedServices;

public sealed class DatabaseWarmupService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;

    private readonly ILogger<DatabaseWarmupService> _logger;

    public DatabaseWarmupService(
        IServiceScopeFactory scopeFactory,
        ILogger<DatabaseWarmupService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        await Task.Yield();

        var total = Stopwatch.StartNew();
        var stage = Stopwatch.StartNew();

        using var timeout = CancellationTokenSource
            .CreateLinkedTokenSource(stoppingToken);

        timeout.CancelAfter(TimeSpan.FromSeconds(30));

        var ct = timeout.Token;

        try
        {
            await using var scope =
                _scopeFactory.CreateAsyncScope();

            var db = scope.ServiceProvider
                .GetRequiredService<AppDbContext>();

            _logger.LogInformation(
                "DB warmup: context resolved in {ElapsedMs} ms",
                stage.ElapsedMilliseconds
            );

            stage.Restart();

            _ = db.Model;

            _logger.LogInformation(
                "DB warmup: EF model initialized in {ElapsedMs} ms",
                stage.ElapsedMilliseconds
            );

            stage.Restart();

            await db.Database.OpenConnectionAsync(ct);

            try
            {
                _logger.LogInformation(
                    "DB warmup: MySQL connection opened in {ElapsedMs} ms",
                    stage.ElapsedMilliseconds
                );

                stage.Restart();

                await db.Users
                    .AsNoTracking()
                    .AnyAsync(ct);

                _logger.LogInformation(
                    "DB warmup: first query completed in {ElapsedMs} ms",
                    stage.ElapsedMilliseconds
                );
            }
            finally
            {
                await db.Database.CloseConnectionAsync();
            }

            _logger.LogInformation(
                "DB warmup completed in {ElapsedMs} ms",
                total.ElapsedMilliseconds
            );
        }
        catch (OperationCanceledException)
            when (stoppingToken.IsCancellationRequested)
        {
            _logger.LogInformation(
                "DB warmup canceled during shutdown"
            );
        }
        catch (OperationCanceledException)
            when (ct.IsCancellationRequested)
        {
            _logger.LogWarning(
                "DB warmup timed out after {ElapsedMs} ms",
                total.ElapsedMilliseconds
            );
        }
        catch (Exception ex)
        {
            _logger.LogWarning(
                "DB warmup failed after {ElapsedMs} ms: {ErrorType}",
                total.ElapsedMilliseconds,
                ex.GetType().Name
            );
        }
    }
}