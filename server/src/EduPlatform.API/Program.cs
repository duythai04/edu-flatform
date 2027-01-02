using System.Diagnostics;
using System.Text;
using System.Text.Json.Serialization;
using EduPlatform.API.HostedServices;
using EduPlatform.Application.Interfaces;
using EduPlatform.Infrastructure.Persistence;
using EduPlatform.Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var startupTimer = Stopwatch.StartNew();

var builder = WebApplication.CreateBuilder(args);

var port = Environment.GetEnvironmentVariable("PORT") ?? "8080";

builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy
            .WithOrigins(
                "https://classnova.io.vn",
                "https://www.classnova.io.vn",
                "https://edu-flatform-project.vercel.app",
                "http://localhost:5173"
            )
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddControllers().AddJsonOptions(options =>
{
    options.JsonSerializerOptions.ReferenceHandler =
        ReferenceHandler.IgnoreCycles;

    options.JsonSerializerOptions.WriteIndented =
        builder.Environment.IsDevelopment();
});

var connectionString = builder.Configuration
    .GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "DefaultConnection is missing."
    );

var serverVersion = builder.Environment.IsDevelopment()
    ? new MySqlServerVersion(new Version(8, 0, 46))
    : new MySqlServerVersion(new Version(8, 4, 13));

builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseMySql(connectionString, serverVersion);
});

if (builder.Configuration.GetValue<bool>("Startup:WarmupDatabase"))
{
    builder.Services.AddHostedService<DatabaseWarmupService>();
}

var jwtKey = builder.Configuration["Jwt:Key"];

if (
    string.IsNullOrWhiteSpace(jwtKey) ||
    Encoding.UTF8.GetByteCount(jwtKey) < 32
)
{
    throw new InvalidOperationException(
        "Jwt:Key must contain at least 32 bytes."
    );
}

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters =
            new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,

                ValidIssuer =
                    builder.Configuration["Jwt:Issuer"],

                ValidAudience =
                    builder.Configuration["Jwt:Audience"],

                IssuerSigningKey = new SymmetricSecurityKey(
                    Encoding.UTF8.GetBytes(jwtKey)
                )
            };
    });

builder.Services.AddAuthorization();

builder.Services.AddScoped<IJwtService, JwtService>();

builder.Services.AddScoped<IClassroomService, ClassroomService>();

builder.Services.AddScoped<IAnnouncementService, AnnouncementService>();

builder.Services.AddScoped<IAssignmentService, AssignmentService>();

builder.Services.AddScoped<ISubmissionService, SubmissionService>();

builder.Services.AddScoped<ICommentService, CommentService>();

builder.Services.AddScoped<IStorageService, SupabaseStorageService>();

builder.Services.AddScoped<IDashboardService, DashboardService>();

builder.Services.AddScoped<IAttendanceService, AttendanceService>();

builder.Services.AddScoped<IAttendanceQrService, AttendanceQrService>();

builder.Services.AddScoped<ICalendarService, CalendarService>();

builder.Services.AddScoped<IStudentManagementService, StudentManagementService>();

builder.Services.AddScoped<IClassroomPeopleService,ClassroomPeopleService>();

var supabaseUrl =
    builder.Configuration["Supabase:Url"]?.Trim();

var supabaseKey =
    builder.Configuration["Supabase:ServiceKey"]?.Trim();

if (
    !Uri.TryCreate(
        supabaseUrl,
        UriKind.Absolute,
        out var supabaseUri
    ) ||
    supabaseUri.Scheme != Uri.UriSchemeHttps ||
    string.IsNullOrWhiteSpace(supabaseUri.Host)
)
{
    throw new InvalidOperationException(
        "Supabase:Url is missing or invalid."
    );
}

if (string.IsNullOrWhiteSpace(supabaseKey))
{
    throw new InvalidOperationException(
        "Supabase:ServiceKey is missing."
    );
}

var supabaseTimer = Stopwatch.StartNew();

var supabase = new Supabase.Client(
    supabaseUrl!.TrimEnd('/'),
    supabaseKey
);

await supabase.InitializeAsync();

supabaseTimer.Stop();

builder.Services.AddSingleton(supabase);

builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "EduPlatform API",
        Version = "v1"
    });

    options.AddSecurityDefinition(
        "Bearer",
        new OpenApiSecurityScheme
        {
            Name = "Authorization",
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            In = ParameterLocation.Header
        }
    );

    options.AddSecurityRequirement(
        new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                    }
                },

                Array.Empty<string>()
            }
        }
    );
});

var app = builder.Build();

app.Logger.LogInformation(
    "Startup: Supabase initialized in {ElapsedMs} ms",
    supabaseTimer.ElapsedMilliseconds
);

app.Lifetime.ApplicationStarted.Register(() =>
{
    app.Logger.LogInformation(
        "Startup: ASP.NET Core started in {ElapsedMs} ms",
        startupTimer.ElapsedMilliseconds
    );
});

app.UseSwagger();

app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint(
        "/swagger/v1/swagger.json",
        "EduPlatform API v1"
    );

    c.RoutePrefix = "swagger";
});

app.UseStaticFiles();

app.UseRouting();

app.UseCors("AllowFrontend");

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();

app.Run();