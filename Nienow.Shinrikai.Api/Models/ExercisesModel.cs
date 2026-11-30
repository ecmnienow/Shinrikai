namespace Nienow.Shinrikai.Api.Models
{
    public sealed class CheckExerciseRequest(int answer)
    {
        public int Answer { get; } = answer;
    }
}
