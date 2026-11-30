namespace Nienow.Shinrikai.Api.Models
{
    public sealed class NotificationMessage(int id, string message)
    {
        public int Id { get; } = id;
        public string Message { get; } = message;
    }
}
