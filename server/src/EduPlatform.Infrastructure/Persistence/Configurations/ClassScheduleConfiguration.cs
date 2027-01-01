using EduPlatform.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EduPlatform.Infrastructure.Persistence.Configurations;

public class ClassScheduleConfiguration
    : IEntityTypeConfiguration<ClassSchedule>
{
    public void Configure(EntityTypeBuilder<ClassSchedule> entity)
    {
        entity.ToTable("ClassSchedules");

        entity.HasKey(s => s.Id);

        entity.Property(s => s.Title)
            .HasMaxLength(150)
            .IsRequired();

        entity.Property(s => s.Location)
            .HasMaxLength(150);

        entity.Property(s => s.Description)
            .HasMaxLength(1000);

        entity.Property(s => s.StartAtUtc)
            .IsRequired();

        entity.Property(s => s.EndAtUtc)
            .IsRequired();

        entity.HasOne(s => s.Classroom)
            .WithMany()
            .HasForeignKey(s => s.ClassroomId)
            .OnDelete(DeleteBehavior.Restrict);

        entity.HasIndex(s => new
        {
            s.ClassroomId,
            s.IsDeleted,
            s.StartAtUtc
        });
    }
}