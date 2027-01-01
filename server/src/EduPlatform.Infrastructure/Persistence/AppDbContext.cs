using EduPlatform.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using EduPlatform.Infrastructure.Persistence.Configurations;


namespace EduPlatform.Infrastructure.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options) { }

    public DbSet<User> Users { get; set; }
    public DbSet<Classroom> Classrooms { get; set; }
    public DbSet<ClassroomMember> ClassroomMembers { get; set; }
    public DbSet<Assignment> Assignments { get; set; }
    public DbSet<Announcement> Announcements { get; set; }
    public DbSet<AssignmentFile> AssignmentFiles { get; set; }
    public DbSet<Submission> Submissions { get; set; }
    public DbSet<Comment> Comments { get; set; }

    public DbSet<AttendanceSession> AttendanceSessions { get; set; }
    public DbSet<AttendanceRecord> AttendanceRecords { get; set; }
    public DbSet<ClassSchedule> ClassSchedules { get; set; }
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Assignment>()
            .HasOne(a => a.Classroom)
            .WithMany(c => c.Assignments)
            .HasForeignKey(a => a.ClassroomId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Comment>()
            .HasOne(c => c.ParentComment)
            .WithMany(c => c.Replies)
            .HasForeignKey(c => c.ParentCommentId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Comment>()
            .HasOne(c => c.Classroom)
            .WithMany(c => c.Comments)
            .HasForeignKey(c => c.ClassroomId)
            .OnDelete(DeleteBehavior.NoAction);

        modelBuilder.Entity<Comment>()
            .HasOne(c => c.User)
            .WithMany(u => u.Comments)
            .HasForeignKey(c => c.UserId)
            .OnDelete(DeleteBehavior.NoAction);



        modelBuilder.Entity<AttendanceSession>(entity =>
        {
            entity.ToTable("AttendanceSessions");

            entity.Property(s => s.Title)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(s => s.QrTokenHash)
                .HasMaxLength(64)
                .IsUnicode(false);

            entity.HasOne(s => s.Classroom)
                .WithMany()
                .HasForeignKey(s => s.ClassroomId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(s => s.CreatedBy)
                .WithMany()
                .HasForeignKey(s => s.CreatedById)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(s => new
            {
                s.ClassroomId,
                s.OpenedAtUtc
            });
        });

        modelBuilder.Entity<AttendanceRecord>(entity =>
        {
            entity.ToTable("AttendanceRecords");

            entity.Property(r => r.Status)
                .HasConversion<int>()
                .IsRequired();

            entity.Property(r => r.Note)
                .HasMaxLength(500);

            entity.HasOne(r => r.AttendanceSession)
                .WithMany(s => s.Records)
                .HasForeignKey(r => r.AttendanceSessionId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(r => r.Student)
                .WithMany()
                .HasForeignKey(r => r.StudentId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(r => r.MarkedBy)
                .WithMany()
                .HasForeignKey(r => r.MarkedById)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(r => new
            {
                r.AttendanceSessionId,
                r.StudentId
            }).IsUnique();
        });

        modelBuilder.ApplyConfiguration(
            new ClassScheduleConfiguration()
        );
    }
}