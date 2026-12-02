namespace LaundryGo.Api.Contracts;

public sealed record StaffCustomerOrderResponse(
    string Id,
    string CustomerId,
    string Customer,
    string Phone,
    string Service,
    string Status,
    DateTimeOffset CreatedAt,
    decimal Total,
    decimal PaidAmount);

public sealed record StaffCustomerResponse(
    string Id,
    string Name,
    string? Email,
    string? Phone,
    DateTimeOffset CreatedAt,
    bool IsRegistered,
    bool IsActive,
    int OrderCount,
    int ActiveOrders,
    decimal TotalSpent,
    bool RewardReady,
    IReadOnlyList<StaffCustomerOrderResponse> Orders);
