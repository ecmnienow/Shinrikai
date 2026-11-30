namespace Nienow.Shinrikai.Api.Models
{
    public sealed class InteractionRequest(string action, string? option)
    {
        public string Action { get; } = action;
        public string? Option { get; } = option;
    }
}
