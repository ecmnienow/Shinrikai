using System.Collections.Generic;
using System.Text.Json.Serialization;
using Nienow.Shinrikai.Core;

namespace Nienow.Shinrikai.Exercises
{
    /// <summary>Port de TExercise.cs.</summary>
    public class TExercise
    {
        public int ID { get; set; }
        public int GrammarId { get; set; }
        public int TextId { get; set; }
        public string Question { get; set; } = string.Empty;
        public string Option1 { get; set; } = string.Empty;
        public string Option2 { get; set; } = string.Empty;
        public string Option3 { get; set; } = string.Empty;
        public string Option4 { get; set; } = string.Empty;
        /// <summary>1 a 4.</summary>
        public int RightAnswer { get; set; }
        public EJLPT Level { get; set; } = EJLPT.None;

        [JsonIgnore] public string[] Options => new[] { Option1, Option2, Option3, Option4 };
    }

    /// <summary>
    /// O que o aluno recebe. O original devolvia o TExercise inteiro, com a resposta certa visível no
    /// navegador; aqui ela fica só no servidor.
    /// </summary>
    public record ExerciseQuestion(int Id, string Question, IReadOnlyList<ExerciseOption> Options);

    public record ExerciseOption(int Value, string Text);
}
