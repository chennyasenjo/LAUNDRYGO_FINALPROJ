using LaundryGo.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LaundryGo.Api.Data;

public sealed class LaundryGoDbContext(DbContextOptions<LaundryGoDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Service> Services => Set<Service>();
    public DbSet<AddOn> AddOns => Set<AddOn>();
    public DbSet<OrderAddOn> OrderAddOns => Set<OrderAddOn>();
    public DbSet<OrderStatus> OrderStatuses => Set<OrderStatus>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderStatusHistory> OrderStatusHistories => Set<OrderStatusHistory>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<PickupToken> PickupTokens => Set<PickupToken>();
    public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();
    public DbSet<ShopSettings> ShopSettings => Set<ShopSettings>();
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("Users", table =>
            {
                table.HasCheckConstraint("CK_Users_EmailOrPhone", "[Email] IS NOT NULL OR [Phone] IS NOT NULL");
                table.HasCheckConstraint("CK_Users_RoleId", "[RoleId] IN (1, 2, 3)");
            });
            entity.HasKey(x => x.UserId);
            entity.Property(x => x.Email).HasMaxLength(254);
            entity.Property(x => x.Phone).HasMaxLength(32);
            entity.Property(x => x.PasswordHash).HasMaxLength(512).IsRequired();
            entity.Property(x => x.FullName).HasMaxLength(120).IsRequired();
            entity.Property(x => x.Address).HasMaxLength(500);
            entity.Property(x => x.ProfilePhoto).HasColumnType("varbinary(max)");
            entity.Property(x => x.ProfilePhotoContentType).HasMaxLength(32);
            entity.Property(x => x.SecurityStamp).HasDefaultValueSql("NEWID()");
            entity.Property(x => x.CreatedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.UpdatedAt).HasColumnType("datetimeoffset(0)");
            entity.HasIndex(x => x.Email).IsUnique().HasFilter("[Email] IS NOT NULL");
            entity.HasIndex(x => x.Phone).IsUnique().HasFilter("[Phone] IS NOT NULL");
        });

        modelBuilder.Entity<Service>(entity =>
        {
            entity.ToTable("Services", table =>
            {
                table.HasCheckConstraint("CK_Services_PricePerKg", "[PricePerKg] >= 0");
                table.HasCheckConstraint("CK_Services_MinimumWeightKg", "[MinimumWeightKg] > 0");
                table.HasCheckConstraint("CK_Services_TurnaroundHours", "[TurnaroundHours] > 0");
            });
            entity.HasKey(x => x.ServiceId);
            entity.Property(x => x.Code).HasMaxLength(64).IsRequired();
            entity.Property(x => x.Name).HasMaxLength(100).IsRequired();
            entity.Property(x => x.Description).HasMaxLength(1000);
            entity.Property(x => x.PricePerKg).HasPrecision(10, 2);
            entity.Property(x => x.MinimumWeightKg).HasPrecision(8, 3).HasDefaultValue(0.5m);
            entity.Property(x => x.PhotoContentType).HasMaxLength(32);
            entity.Property(x => x.CreatedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.UpdatedAt).HasColumnType("datetimeoffset(0)");
            entity.HasIndex(x => x.Code).IsUnique();
            entity.HasData(
                new Service { ServiceId = 1, Code = "wash-dry-fold", Name = "Wash, Dry & Fold", PricePerKg = 30, Description = "Everyday clothes washed, dried, and neatly folded.", TurnaroundHours = 24, IsActive = true },
                new Service { ServiceId = 2, Code = "wash-dry-press", Name = "Wash, Dry & Press", PricePerKg = 50, Description = "Clothes washed, dried, and pressed for a ready-to-wear finish.", TurnaroundHours = 48, IsActive = true },
                new Service { ServiceId = 3, Code = "heavy-laundry", Name = "Heavy Laundry", PricePerKg = 40, Description = "For bedsheets, towels, tablecloths, and other heavier household laundry.", TurnaroundHours = 48, IsActive = true },
                new Service { ServiceId = 4, Code = "comforter-curtains", Name = "Comforters & Curtains", PricePerKg = 70, Description = "Special care for bulky bedding and curtains.", TurnaroundHours = 72, IsActive = true });
        });

        modelBuilder.Entity<AddOn>(entity =>
        {
            entity.ToTable("AddOns", table => table.HasCheckConstraint("CK_AddOns_PricePerLoad", "[PricePerLoad] >= 0"));
            entity.HasKey(x => x.AddOnId);
            entity.Property(x => x.Code).HasMaxLength(64).IsRequired();
            entity.Property(x => x.Name).HasMaxLength(100).IsRequired();
            entity.Property(x => x.Description).HasMaxLength(500);
            entity.Property(x => x.PricePerLoad).HasPrecision(10, 2);
            entity.Property(x => x.Unit).HasMaxLength(16).IsRequired().HasDefaultValue("load");
            entity.HasIndex(x => x.Code).IsUnique();
            entity.HasData(
                new AddOn { AddOnId = 1, Code = "downy", Name = "Fabric conditioner / Downy", Description = "Softens fabrics and leaves a fresh, lasting scent.", PricePerLoad = 15, IsActive = true },
                new AddOn { AddOnId = 2, Code = "rinse", Name = "Extra rinse", Description = "A thorough second rinse for sensitive skin or heavy loads.", PricePerLoad = 10, IsActive = true },
                new AddOn { AddOnId = 3, Code = "stain", Name = "Stain treatment", Description = "Targeted pre-wash treatment for tough stains.", PricePerLoad = 20, IsActive = true });
        });

        modelBuilder.Entity<OrderAddOn>(entity =>
        {
            entity.ToTable("OrderAddOns", table => table.HasCheckConstraint("CK_OrderAddOns_PriceSnapshot", "[PriceSnapshot] >= 0"));
            entity.HasKey(x => new { x.OrderId, x.AddOnId });
            entity.Property(x => x.NameSnapshot).HasMaxLength(100).IsRequired();
            entity.Property(x => x.PriceSnapshot).HasPrecision(10, 2);
            entity.HasOne(x => x.Order).WithMany(x => x.AddOns).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.AddOn).WithMany().HasForeignKey(x => x.AddOnId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderStatus>(entity =>
        {
            entity.ToTable("OrderStatuses");
            entity.HasKey(x => x.OrderStatusId);
            entity.Property(x => x.Code).HasMaxLength(32).IsRequired();
            entity.Property(x => x.Name).HasMaxLength(60).IsRequired();
            entity.HasIndex(x => x.Code).IsUnique();
            entity.HasData(
                new OrderStatus { OrderStatusId = 1, Code = "pending_approval", Name = "Pending Approval", SortOrder = 1 },
                new OrderStatus { OrderStatusId = 2, Code = "received", Name = "Received", SortOrder = 2 },
                new OrderStatus { OrderStatusId = 3, Code = "weighed", Name = "Weighed", SortOrder = 3 },
                new OrderStatus { OrderStatusId = 4, Code = "paid", Name = "Paid", SortOrder = 4 },
                new OrderStatus { OrderStatusId = 5, Code = "washing", Name = "Washing", SortOrder = 5 },
                new OrderStatus { OrderStatusId = 6, Code = "drying", Name = "Drying", SortOrder = 6 },
                new OrderStatus { OrderStatusId = 7, Code = "folding", Name = "Folding", SortOrder = 7 },
                new OrderStatus { OrderStatusId = 8, Code = "ready_for_pickup", Name = "Ready for Pickup", SortOrder = 8 },
                new OrderStatus { OrderStatusId = 9, Code = "released", Name = "Released", SortOrder = 9, IsTerminal = true },
                new OrderStatus { OrderStatusId = 10, Code = "rejected", Name = "Rejected", SortOrder = 10, IsTerminal = true });
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.ToTable("Orders", table =>
            {
                table.HasCheckConstraint("CK_Orders_Source", "[Source] IN ('online', 'walk_in')");
                table.HasCheckConstraint("CK_Orders_EstimatedWeight", "[EstimatedWeightKg] >= 0");
                table.HasCheckConstraint("CK_Orders_ActualWeight", "[ActualWeightKg] IS NULL OR [ActualWeightKg] >= 0");
                table.HasCheckConstraint("CK_Orders_PriceSnapshot", "[PricePerKgSnapshot] >= 0");
                table.HasCheckConstraint("CK_Orders_BagsCount", "[BagsCount] IS NULL OR [BagsCount] >= 0");
                table.HasCheckConstraint("CK_Orders_PreferredPaymentMethod", "[PreferredPaymentMethod] IN ('Cash', 'GCash', 'Maya')");
            });
            entity.HasKey(x => x.OrderId);
            entity.Property(x => x.OrderCode).HasMaxLength(32).IsRequired();
            entity.HasIndex(x => x.OrderCode).IsUnique();
            entity.HasIndex(x => new { x.OrderStatusId, x.CreatedAt });
            entity.HasIndex(x => new { x.CustomerUserId, x.CreatedAt });
            entity.HasIndex(x => x.RequestedAt)
                .HasDatabaseName("IX_Orders_RequestedAt")
                .HasFilter("[RequestedAt] IS NOT NULL");
            entity.Property(x => x.CustomerNameSnapshot).HasMaxLength(120).IsRequired();
            entity.Property(x => x.CustomerPhoneSnapshot).HasMaxLength(32).IsRequired();
            entity.Property(x => x.ServiceNameSnapshot).HasMaxLength(100).IsRequired();
            entity.Property(x => x.Source).HasMaxLength(16).IsRequired();
            entity.Property(x => x.PreferredPaymentMethod).HasMaxLength(16).IsRequired();
            entity.Property(x => x.PricePerKgSnapshot).HasPrecision(10, 2);
            entity.Property(x => x.EstimatedWeightKg).HasPrecision(8, 3);
            entity.Property(x => x.EstimatedTotal).HasPrecision(12, 2);
            entity.Property(x => x.PromotionTitleSnapshot).HasMaxLength(120);
            entity.Property(x => x.PromotionDiscountPercent).HasPrecision(5, 2);
            entity.Property(x => x.PromotionDiscountAmount).HasPrecision(12, 2);
            entity.Property(x => x.ActualWeightKg).HasPrecision(8, 3);
            entity.Property(x => x.Notes).HasMaxLength(2000);
            entity.Property(x => x.RequestedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.EstimatedReadyAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.ReleasedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.CreatedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.UpdatedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.RowVersion).IsRowVersion();
            entity.HasOne(x => x.Customer).WithMany().HasForeignKey(x => x.CustomerUserId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.CreatedBy).WithMany().HasForeignKey(x => x.CreatedByUserId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Status).WithMany().HasForeignKey(x => x.OrderStatusId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Service).WithMany().HasForeignKey(x => x.ServiceId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OrderStatusHistory>(entity =>
        {
            entity.ToTable("OrderStatusHistory");
            entity.HasKey(x => x.OrderStatusHistoryId);
            entity.HasIndex(x => new { x.OrderId, x.ChangedAt });
            entity.Property(x => x.Reason).HasMaxLength(1000);
            entity.Property(x => x.ChangedAt).HasColumnType("datetimeoffset(0)");
            entity.HasOne(x => x.Order).WithMany(x => x.StatusHistory).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.FromStatus).WithMany().HasForeignKey(x => x.FromStatusId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.ToStatus).WithMany().HasForeignKey(x => x.ToStatusId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.ChangedBy).WithMany().HasForeignKey(x => x.ChangedByUserId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.ToTable("Payments", table =>
            {
                table.HasCheckConstraint("CK_Payments_Amount", "[Amount] >= 0");
                table.HasCheckConstraint("CK_Payments_Method", "[Method] IN ('Cash', 'GCash', 'Maya')");
                table.HasCheckConstraint("CK_Payments_Status", "[Status] IN ('pending', 'confirmed', 'voided', 'refunded')");
            });
            entity.HasKey(x => x.PaymentId);
            entity.HasIndex(x => new { x.OrderId, x.CreatedAt });
            entity.HasIndex(x => x.OrderId).IsUnique().HasFilter("[Status] = 'confirmed'");
            entity.HasIndex(x => x.Reference)
                .IsUnique()
                .HasDatabaseName("IX_Payments_ConfirmedGcashReference")
                .HasFilter("[Status] = 'confirmed' AND [Method] = 'GCash' AND [Reference] IS NOT NULL");
            entity.Property(x => x.Amount).HasPrecision(12, 2);
            entity.Property(x => x.Method).HasMaxLength(16).IsRequired();
            entity.Property(x => x.Status).HasMaxLength(16).IsRequired();
            entity.Property(x => x.Reference).HasMaxLength(120);
            entity.Property(x => x.SenderPhone).HasMaxLength(32);
            entity.Property(x => x.SubmissionNote).HasMaxLength(500);
            entity.Property(x => x.ConfirmedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.CreatedAt).HasColumnType("datetimeoffset(0)");
            entity.HasOne(x => x.Order).WithMany(x => x.Payments).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.ConfirmedBy).WithMany().HasForeignKey(x => x.ConfirmedByUserId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.ToTable("Notifications");
            entity.HasKey(x => x.NotificationId);
            entity.HasIndex(x => new { x.UserId, x.ReadAt, x.CreatedAt });
            entity.Property(x => x.Title).HasMaxLength(160).IsRequired();
            entity.Property(x => x.Message).HasMaxLength(2000).IsRequired();
            entity.Property(x => x.ReadAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.CreatedAt).HasColumnType("datetimeoffset(0)");
            entity.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Order).WithMany(x => x.Notifications).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.TriggeredBy).WithMany().HasForeignKey(x => x.TriggeredByUserId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.ToTable("AuditLogs");
            entity.HasKey(x => x.AuditLogId);
            entity.HasIndex(x => new { x.EntityType, x.EntityId, x.CreatedAt });
            entity.HasIndex(x => new { x.ActorUserId, x.CreatedAt });
            entity.Property(x => x.ActionCode).HasMaxLength(80).IsRequired();
            entity.Property(x => x.EntityType).HasMaxLength(80).IsRequired();
            entity.Property(x => x.EntityId).HasMaxLength(100);
            entity.Property(x => x.BeforeJson).HasColumnType("nvarchar(max)");
            entity.Property(x => x.AfterJson).HasColumnType("nvarchar(max)");
            entity.Property(x => x.CreatedAt).HasColumnType("datetimeoffset(0)");
            entity.HasOne(x => x.Actor).WithMany().HasForeignKey(x => x.ActorUserId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PickupToken>(entity =>
        {
            entity.ToTable("PickupTokens");
            entity.HasKey(x => x.PickupTokenId);
            entity.HasIndex(x => x.TokenHash).IsUnique();
            entity.HasIndex(x => x.OrderId).IsUnique().HasFilter("[UsedAt] IS NULL AND [RevokedAt] IS NULL");
            entity.HasIndex(x => new { x.OrderId, x.UsedAt, x.ExpiresAt });
            entity.Property(x => x.TokenHash).HasMaxLength(128).IsRequired();
            entity.Property(x => x.ProtectedToken).HasMaxLength(512).IsRequired();
            entity.Property(x => x.ExpiresAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.UsedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.RevokedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.CreatedAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.RowVersion).IsRowVersion();
            entity.HasOne(x => x.Order).WithMany(x => x.PickupTokens).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.IssuedBy).WithMany().HasForeignKey(x => x.IssuedByUserId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PasswordResetToken>(entity =>
        {
            entity.ToTable("PasswordResetTokens", table =>
            {
                table.HasCheckConstraint("CK_PasswordResetTokens_Channel", "[Channel] IN ('email', 'sms')");
                table.HasCheckConstraint("CK_PasswordResetTokens_Attempts", "[Attempts] BETWEEN 0 AND 5");
            });
            entity.HasKey(x => x.UserId);
            entity.Property(x => x.Channel).HasMaxLength(8).IsRequired();
            entity.Property(x => x.CodeSalt).HasMaxLength(16).IsRequired();
            entity.Property(x => x.CodeHash).HasMaxLength(64).IsRequired();
            entity.Property(x => x.ExpiresAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.LastSentAt).HasColumnType("datetimeoffset(0)");
            entity.Property(x => x.RowVersion).IsRowVersion();
            entity.HasOne(x => x.User).WithOne().HasForeignKey<PasswordResetToken>(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
