import type { BackendPageMap, BrowserCommand, BrowserCommandResult } from "../core/backend-map.js";
import type { OutcomeMetric } from "./evolution-loop.js";

export type SelectorHealthInput = {
  pageMap: BackendPageMap;
  commandResults: BrowserCommandResult[];
};

export type RecipeOutcome = {
  recipeId: string;
  successRate: number;
  roi?: number;
  sampleSize: number;
};

export type SelfPurificationInput = {
  maps: SelectorHealthInput[];
  commands: BrowserCommand[];
  outcomes: OutcomeMetric[];
  recipeOutcomes?: RecipeOutcome[];
};

export type SelfPurificationReport = {
  staleSelectors: Array<{
    elementId: string;
    label: string;
    selector: string;
    reason: string;
  }>;
  riskChanges: Array<{
    commandId: string;
    from: BrowserCommand["risk"];
    to: "medium" | "high";
    reason: string;
  }>;
  recipePromotions: Array<{
    recipeId: string;
    reason: string;
  }>;
  recipeDemotions: Array<{
    recipeId: string;
    reason: string;
  }>;
  newUnknowns: Array<{
    pageSignature: string;
    reason: string;
  }>;
  humanReviewNeeded: Array<{
    subject: string;
    reason: string;
  }>;
};

export class SelfPurificationLoop {
  inspect(input: SelfPurificationInput): SelfPurificationReport {
    const report: SelfPurificationReport = {
      staleSelectors: [],
      riskChanges: [],
      recipePromotions: [],
      recipeDemotions: [],
      newUnknowns: [],
      humanReviewNeeded: []
    };

    this.inspectMaps(input.maps, report);
    this.inspectCommands(input.commands, input.maps, report);
    this.inspectRecipes(input.recipeOutcomes ?? [], report);
    this.inspectOutcomes(input.outcomes, report);

    return report;
  }

  private inspectMaps(maps: SelectorHealthInput[], report: SelfPurificationReport): void {
    for (const entry of maps) {
      const failedCommands = entry.commandResults.filter((result) => !result.ok);
      const failedText = failedCommands.map((result) => result.message.toLowerCase()).join(" ");

      for (const element of entry.pageMap.elements) {
        if (element.confidence < 0.45) {
          report.humanReviewNeeded.push({
            subject: element.id,
            reason: `Low-confidence element mapping for "${element.label}".`
          });
        }

        if (element.selector && failedText.includes(element.selector.toLowerCase())) {
          report.staleSelectors.push({
            elementId: element.id,
            label: element.label,
            selector: element.selector,
            reason: "A command result explicitly reported this selector as failed."
          });
        }
      }

      if (entry.pageMap.elements.length === 0) {
        report.newUnknowns.push({
          pageSignature: entry.pageMap.pageSignature,
          reason: "Observed page produced no actionable elements."
        });
      }
    }
  }

  private inspectCommands(
    commands: BrowserCommand[],
    maps: SelectorHealthInput[],
    report: SelfPurificationReport
  ): void {
    const resultByCommandId = new Map<string, BrowserCommandResult>();
    for (const entry of maps) {
      for (const result of entry.commandResults) resultByCommandId.set(result.commandId, result);
    }

    for (const command of commands) {
      const result = resultByCommandId.get(command.id);
      if (!result || result.ok) continue;

      const message = result.message.toLowerCase();
      if (command.risk === "read" || command.risk === "low") {
        if (message.includes("modal") || message.includes("confirm") || message.includes("save")) {
          report.riskChanges.push({
            commandId: command.id,
            from: command.risk,
            to: "medium",
            reason: "Low-risk command encountered a state-changing or confirmation surface."
          });
        }
      }

      if (message.includes("permission") || message.includes("forbidden") || message.includes("delete")) {
        report.riskChanges.push({
          commandId: command.id,
          from: command.risk,
          to: "high",
          reason: "Command encountered permission, destructive, or irreversible semantics."
        });
      }
    }
  }

  private inspectRecipes(recipeOutcomes: RecipeOutcome[], report: SelfPurificationReport): void {
    for (const recipe of recipeOutcomes) {
      if (recipe.sampleSize < 3) continue;

      if (recipe.successRate >= 0.85 && (recipe.roi ?? 0) >= 3) {
        report.recipePromotions.push({
          recipeId: recipe.recipeId,
          reason: "Recipe has enough samples with strong success and ROI."
        });
      }

      if (recipe.successRate < 0.5 || (recipe.roi !== undefined && recipe.roi < 1.2)) {
        report.recipeDemotions.push({
          recipeId: recipe.recipeId,
          reason: "Recipe underperformed and should require review before reuse."
        });
      }
    }
  }

  private inspectOutcomes(outcomes: OutcomeMetric[], report: SelfPurificationReport): void {
    const recent = outcomes.slice(-5);
    const blocked = recent.reduce((sum, outcome) => sum + (outcome.blockedActionCount ?? 0), 0);

    if (blocked >= 3) {
      report.humanReviewNeeded.push({
        subject: "action_policy",
        reason: "Recent runs produced repeated blocked actions; approval copy and risk scoring need review."
      });
    }
  }
}
