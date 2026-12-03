(function (root) {
  "use strict";
  const connections = {
    communication: ["communication", 9],
    access: [null, 10],
    quality: ["process", 5],
    timeliness: ["process", 6],
    cost: [null, 6]
  };

  function evidence(study, dimension) {
    const [themeId, actionId] = connections[dimension.id];
    return {
      dimension,
      theme: study.themes.find(theme => theme.id === themeId),
      action: study.actions.find(action => action.id === actionId),
      related: dimension.id === "cost"
    };
  }

  function actionText(finding) {
    const { action, related } = finding;
    return related
      ? "A related proposal is workstream 6, which covers payroll and administrative delays. Appendix 5 gives it a timeliness target, while cost and payment processes has no separate target there."
      : "Workstream " + action.id + ", " + action.title + ", proposes this response: " + action.official;
  }

  function answer(question, context, study) {
    if (!study) return null;
    const q = question.toLowerCase();
    const asksOwner = /\b(who|owner|responsible|leads?|when|timeline)\b/.test(q);
    const wantsAction = /\b(action|recommend\w*|workstream|fix|address\w*|do about|improv\w*|respond)\b/.test(q);
    const asksEvidence = /\b(staff|explain this finding|what does .* mean)\b/.test(q);
    const lowest = /\b(lowest|worst|bottom|weakest)\b/.test(q);
    const followUp = /\b(it|that|this|they|them)\b/.test(q);
    const dimension = study.dimensions.find(item => q.includes(item.name.toLowerCase()) || q.includes(item.short.toLowerCase()));
    const previous = study.dimensions.find(item => item.id === context?.finding);
    const division = study.divisions.find(item => q.includes(item.name.toLowerCase()));
    const lowestDimension = study.dimensions.reduce((a, b) => a.score <= b.score ? a : b);
    const lowestDivision = study.divisions.reduce((a, b) => a.score <= b.score ? a : b);
    const scopedToDivision = /\bdivision(s|al)?\b/.test(q);
    if (/\b(compare|versus|difference between)\b/.test(q)) return null;
    const selected = dimension || (lowest ? lowestDimension : followUp ? previous : null);
    if ((!wantsAction && !asksEvidence && !asksOwner) || division || (!selected && !lowest)) return null;
    if (lowest && scopedToDivision && !dimension) return {
      text: lowestDivision.name + " had the lowest overall divisional score (" + lowestDivision.score + "%). Appendix 5 sets out Ministry-wide proposals. The score alone cannot establish which action would have the greatest effect in that division.",
      pages: [27, 70], kind: "Study synthesis", context: { ...context, kind: "division", id: study.divisions.indexOf(lowestDivision) },
      next: ["What was the lowest service dimension and which action addresses it?"]
    };
    const finding = evidence(study, selected);
    const parts = [selected.name + " scored " + selected.score + "% across the Ministry. " + selected.insight];
    const pages = [26];
    if (lowest && !dimension && !/\bdimensions?\b/.test(q)) {
      parts.push("By division, the lowest overall score was " + lowestDivision.name + " at " + lowestDivision.score + "%. This is a different measure.");
      pages.push(27);
    }
    if (finding.theme) {
      parts.push("Staff perspective: " + finding.theme.summary);
      pages.push(finding.theme.page);
    }
    parts.push(actionText(finding));
    pages.push(finding.action.page);
    if (asksOwner) {
      parts.push("The proposed leads are " + finding.action.owner + ". Timing: " + finding.action.period + ".");
    }
    return {
      text: parts.join("\n\n"), pages, kind: "Study synthesis",
      context: { ...context, kind: "dimension", id: study.dimensions.indexOf(selected), finding: selected.id },
      actions: [{ route: "action", label: "Explore the improvement roadmap" }],
      next: ["Who would lead the proposed action?", "Where did you get that?"]
    };
  }

  root.StudyReasoning = { evidence, actionText, answer };
})(window);
