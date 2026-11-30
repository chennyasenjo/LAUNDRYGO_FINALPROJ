namespace LaundryGo.Api.Models;

public sealed class ShopSettings
{
    public short ShopSettingsId { get; set; }
    public required string SettingsJson { get; set; }
}
