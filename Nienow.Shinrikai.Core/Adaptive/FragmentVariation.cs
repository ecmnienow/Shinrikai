using System;
using Monitor = Nienow.Helper.Monitor;

namespace Nienow.Shinrikai.Core.Adaptive
{
    /// <summary>
    /// Técnica 4.1 — variação de fragmento. Um erro coloca o contador do item em 10 e o item passa a
    /// aparecer em "Refazer erradas" (contador &gt; 0); cada acerto decrementa, e só ao zerar conta
    /// como sucesso. Port 1:1 dos ManageMistake originais, inclusive as diferenças entre módulos.
    /// </summary>
    public static class FragmentVariation
    {
        public const int ResetCounter = 10;

        /// <summary>VocabularyManager.ManageMistake: acerto com contador &lt;= 1 zera e conta sucesso.</summary>
        public static Monitor ApplyVocabulary(Monitor monitor, bool correct, DateTime now) =>
            Apply(monitor, correct, now, 1);

        /// <summary>KanjiManager.ManageMistake: igual ao de vocabulário.</summary>
        public static Monitor ApplyKanji(Monitor monitor, bool correct, DateTime now) => Apply(monitor, correct, now, 1);

        /// <summary>
        /// TranscriptionManager.ManageMistake: diferente dos outros, só zera e conta sucesso com
        /// contador &lt;= 0. Com contador 1 o acerto apenas decrementa. Mantido como no original.
        /// </summary>
        public static Monitor ApplyTranscription(Monitor monitor, bool correct, DateTime now) =>
            Apply(monitor, correct, now, 0);

        /// <summary>
        /// TextManager.RegisterLackOfKnowledge: o aluno clicou na palavra do stretchtext. Conta falha
        /// só se o contador estava em 0; sempre reinicia em 10.
        /// </summary>
        public static Monitor RegisterLackOfKnowledge(Monitor monitor)
        {
            if (monitor.Counter == 0)
                monitor.FailCounter++;

            monitor.Counter = ResetCounter;
            return monitor;
        }

        /// <summary>ExercisesManager.ManageMistake: exercícios só acumulam sucessos e falhas.</summary>
        public static Monitor ApplyExercise(Monitor monitor, bool correct, DateTime now)
        {
            if (correct)
            {
                monitor.SuccessCounter++;
                monitor.LastHittedTime = now;
            }
            else
            {
                monitor.FailCounter++;
            }
            return monitor;
        }

        private static Monitor Apply(Monitor monitor, bool correct, DateTime now, int successThreshold)
        {
            if (correct)
            {
                if (monitor.Counter <= successThreshold)
                {
                    monitor.Counter = 0;
                    monitor.SuccessCounter++;
                    monitor.LastHittedTime = now;
                }
                else
                {
                    monitor.Counter--;
                }
            }
            else
            {
                if (monitor.Counter <= 0)
                    monitor.FailCounter++;

                monitor.Counter = ResetCounter;
            }

            return monitor;
        }
    }
}
