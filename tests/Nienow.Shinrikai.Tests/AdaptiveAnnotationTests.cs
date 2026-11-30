using System.Collections.Generic;
using Nienow.Helper;
using Nienow.Shinrikai.Core;
using Nienow.Shinrikai.Core.Adaptive;
using Xunit;

namespace Nienow.Shinrikai.Tests
{
    public class AdaptiveAnnotationTests
    {
        private static readonly ExerciseLevel[] Exercises = { new ExerciseLevel(1, EJLPT.N5), new ExerciseLevel(2, EJLPT.N5) };

        private static Monitor M(int id, int fails, int successes) =>
            new Monitor { VcbID = id, FailCounter = fails, SuccessCounter = successes };

        [Theory]
        [InlineData(false, true, EStudyStatus.Locked)]
        [InlineData(true, false, EStudyStatus.New)]
        [InlineData(true, true, EStudyStatus.Studied)]
        public void Without_exercises_depends_on_lock_and_reading(bool unlocked, bool read, EStudyStatus expected) =>
            Assert.Equal(expected, AdaptiveAnnotation.Status(unlocked, read, new ExerciseLevel[0], new Dictionary<int, Monitor>(), EJLPT.N5));

        [Fact]
        public void Locked_wins_over_exercise_history() =>
            Assert.Equal(EStudyStatus.Locked, AdaptiveAnnotation.Status(false, true, Exercises, new Dictionary<int, Monitor> { { 1, M(1, 0, 3) } }, EJLPT.N5));

        [Fact]
        public void More_fails_than_successes_in_any_exercise_asks_for_review()
        {
            var monitors = new Dictionary<int, Monitor> { { 1, M(1, 0, 2) }, { 2, M(2, 2, 1) } };
            Assert.Equal(EStudyStatus.Review, AdaptiveAnnotation.Status(true, true, Exercises, monitors, EJLPT.N5));
        }

        [Fact]
        public void All_exercises_hit_is_mastered()
        {
            var monitors = new Dictionary<int, Monitor> { { 1, M(1, 1, 1) }, { 2, M(2, 0, 1) } };
            Assert.Equal(EStudyStatus.Mastered, AdaptiveAnnotation.Status(true, true, Exercises, monitors, EJLPT.N5));
        }

        [Fact]
        public void Some_exercises_unanswered_is_only_studied() =>
            Assert.Equal(EStudyStatus.Studied, AdaptiveAnnotation.Status(true, false, Exercises, new Dictionary<int, Monitor> { { 1, M(1, 0, 1) } }, EJLPT.N5));

        [Fact]
        public void Exercises_above_the_student_level_are_ignored()
        {
            var exercises = new[] { new ExerciseLevel(1, EJLPT.N5), new ExerciseLevel(2, EJLPT.N3) };
            Assert.Equal(EStudyStatus.Mastered, AdaptiveAnnotation.Status(true, true, exercises, new Dictionary<int, Monitor> { { 1, M(1, 0, 1) } }, EJLPT.N5));
        }
    }
}
