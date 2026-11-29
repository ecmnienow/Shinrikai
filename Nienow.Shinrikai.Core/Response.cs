namespace Nienow.Shinrikai.Core
{
    /// <summary>Resultado de uma operação: OK ou a mensagem de erro para o usuário.</summary>
    public class Response
    {
        public bool OK { get; set; }
        public string? Message { get; set; }

        public static Response Ok(string? message = null) => new Response { OK = true, Message = message };

        public static Response Fail(string message) => new Response { OK = false, Message = message };
    }
}
