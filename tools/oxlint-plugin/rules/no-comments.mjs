import { defineRule } from "@oxlint/plugins";

const DIRECTIVES = [
  /^\/\/\s*oxlint-disable-next-line\s+\S+.*\s--\s+\S/,
  /^\/\/\s*@ts-expect-error\s+\S/,
  /^\/\/\/\s*<reference\s/,
  /^\/\*\s*[@#]__PURE__\s*\*\/$/,
];

export const MESSAGE =
  "Write no comments. Put the reason in a name, a type, a test, or the doc that owns the decision (CODING_STANDARDS.md#write-no-comments).";

export function isDirective(text) {
  return DIRECTIVES.some((pattern) => pattern.test(text));
}

export function commentText(comment) {
  return comment.type === "Line" ? `//${comment.value}` : `/*${comment.value}*/`;
}

export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Reject every source comment except tool directives that carry their own reason.",
    },
    schema: [],
  },
  create(context) {
    for (const comment of context.sourceCode.getAllComments()) {
      if (comment.type !== "Line" && comment.type !== "Block") continue;
      if (isDirective(commentText(comment))) continue;
      context.report({ loc: comment.loc, message: MESSAGE });
    }
    return {};
  },
});
