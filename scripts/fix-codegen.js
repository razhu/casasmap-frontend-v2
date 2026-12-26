const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "../src/lib/graphql/generated.ts");
let content = fs.readFileSync(filePath, "utf8");

// Remove entire SuspenseQuery function blocks (overload signatures + implementation)
const lines = content.split("\n");
const out = [];
let i = 0;
while (i < lines.length) {
  const line = lines[i];

  // Skip SuspenseQuery export function declarations
  if (/^export function \w+SuspenseQuery/.test(line)) {
    if (!line.includes("{")) {
      // Overload signature (no body) — skip single line
      i++;
      continue;
    }
    // Implementation body — skip until matching closing brace
    i++;
    let depth = 1;
    while (i < lines.length && depth > 0) {
      for (const ch of lines[i]) {
        if (ch === "{") depth++;
        if (ch === "}") depth--;
      }
      i++;
    }
    continue;
  }

  // Skip SuspenseQueryHookResult type exports
  if (/^export type \w+SuspenseQuery(HookResult|Hook)/.test(line)) {
    i++;
    continue;
  }

  out.push(line);
  i++;
}
content = out.join("\n");

// Remove SkipToken from union types in regular query hook signatures
content = content.replace(/ApolloReactHooks\.SkipToken \| /g, "");
// Remove skipToken short-circuit in hook bodies
content = content.replace(
  /baseOptions === ApolloReactHooks\.skipToken \? baseOptions : /g,
  ""
);

// Legacy patterns (Apollo.* prefix, older codegen versions)
content = content.replace(/Apollo\.SkipToken \| /g, "");
content = content.replace(/Apollo\.skipToken/g, "{}");
content = content.replace(
  /baseOptions === Apollo\.skipToken \? baseOptions : /g,
  ""
);

// Apollo Client 4 no longer exports MutationFunction / BaseMutationOptions
content = content.replace(
  /ApolloReactCommon\.MutationFunction<([^;]*)>;/g,
  "ApolloReactCommon.MutationTuple<$1>[0];"
);
content = content.replace(
  /ApolloReactCommon\.BaseMutationOptions</g,
  "ApolloReactCommon.MutationHookOptions<"
);

fs.writeFileSync(filePath, content, "utf8");
const remaining = (content.match(/useSuspenseQuery|SuspenseQuery|skipToken/g) || []).length;
console.log(
  `✅ Fixed generated.ts — ${remaining} remaining occurrences (should be 0)`
);
