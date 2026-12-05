import { definePlugin } from "@oxlint/plugins";
import noComments from "./rules/no-comments.mjs";

export default definePlugin({
  meta: { name: "open-dictionaries" },
  rules: {
    "no-comments": noComments,
  },
});
