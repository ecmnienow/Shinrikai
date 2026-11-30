using System.Collections.Generic;
using Nienow.Shinrikai.Vocabulary.Model;

namespace Nienow.Shinrikai.Api.Models
{
    public sealed class GenerateTranscriptionRequest(int subjectId, bool mistakes)
    {
        public int SubjectId { get; } = subjectId;
        public bool Mistakes { get; } = mistakes;
    }

    public sealed class CheckTranscriptionRequest(IReadOnlyList<VocabularyAnswer> answers)
    {
        public IReadOnlyList<VocabularyAnswer> Answers { get; } = answers;
    }
}
