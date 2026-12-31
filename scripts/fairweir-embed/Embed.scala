package fairweir.embed

import fairweir.lab.Verdict
import fairweir.sim.{Result, Scenario, Simulation}
import scala.scalajs.js.annotation.JSExportTopLevel

/** Runs the gateway's scheduler for the portfolio demo and returns JSON. */
object Embed:
  @JSExportTopLevel("compare")
  def compare(
      tokensPerMinute: Int,
      batchWorkers: Int,
      batchTokens: Int,
      chatPerMinute: Int,
      chatTokens: Int,
      chatWeight: Int,
  ): String =
    val scenario = Scenario(
      tokensPerMinute = tokensPerMinute,
      batchWorkers = batchWorkers,
      batchTokens = batchTokens,
      chatPerMinute = chatPerMinute,
      chatTokens = chatTokens,
      chatWeight = chatWeight,
    )
    val results = Simulation.compare(scenario)
    val body = results.map(resultJson).mkString(",")
    s"""{"verdict":"${esc(Verdict.of(results))}","durationMs":${scenario.durationMs},"results":[$body]}"""

  private def resultJson(r: Result): String =
    val points = r.chatPoints.map(p => s"""{"at":${p.arrivedAt},"wait":${p.waitMs},"ok":${p.answered}}""").mkString(",")
    val served = r.served.map(s => s"""{"at":${s.startMs},"chat":${s.chatTokens},"batch":${s.batchTokens}}""").mkString(",")
    s"""{"id":"${r.strategy}","label":"${esc(r.strategy.label)}","chatAnswered":${r.chat.answered},"chatFailed":${r.chat.failed},"chatP95WaitMs":${r.chat.p95WaitMs},"batchAnswered":${r.batch.answered},"refusals":${r.refusals},"points":[$points],"served":[$served]}"""

  private def esc(text: String): String =
    text.flatMap {
      case '"'  => "\\\""
      case '\\' => "\\\\"
      case c    => c.toString
    }
