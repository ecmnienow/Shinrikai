using System.IO;
using Microsoft.AspNetCore.Http;

namespace Nienow.Shinrikai.Api.Models
{
    public static class FormFileExtensions
    {
        public static byte[]? ReadBytes(this IFormFile? file)
        {
            if ((file?.Length ?? 0) == 0)
                return null;

            using (var stream = new MemoryStream())
            {
                file.CopyTo(stream);
                return stream.ToArray();
            }
        }
    }
}
