namespace Nienow.Shinrikai.Api.Models
{
    /// <summary>Corpo de POST e PUT: só o nome (o id vem da rota).</summary>
    public sealed class SubjectRequest(string? name)
    {
        public string? Name { get; } = name;
    }
}
