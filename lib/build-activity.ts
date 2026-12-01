type BuildToolEvent = {
  name?: unknown;
  args?: Record<string, unknown>;
};

function projectFile(path: unknown) {
  if (typeof path !== "string") return;
  const relative = path.replace(/^\/agent\//, "").replace(/^\.\//, "");
  if (!/^[\w@()[\]./-]{1,160}$/.test(relative)) return;
  if (relative.split("/").some((part) => !part || part.startsWith("."))) return;
  return relative;
}

export function describeBuildActivity({ name, args }: BuildToolEvent) {
  const file = projectFile(args?.path ?? args?.filePath);
  switch (name) {
    case "edit_file":
    case "write_file":
      return file ? `Editing ${file}` : "Editing project files";
    case "read_file":
      return file ? `Reading ${file}` : undefined;
    case "file_search":
    case "grep_search":
      return "Searching project files";
    case "web_search":
      return "Looking up documentation";
    case "record_screen":
    case "browser":
      return "Checking the project in a browser";
    case "run_terminal_cmd": {
      const command = args?.command;
      if (typeof command !== "string") return;
      if (/\b(?:zip|unzip)\s/.test(command)) return "Preparing or checking the ZIP";
      if (/\b(?:playwright|chromium|google-chrome)\b/.test(command)) return "Checking the project in a browser";
      if (/\b(?:npm|pnpm|yarn|bun)\s+(?:ci|install|add)\b/.test(command)) return "Installing project dependencies";
      if (/\b(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?lint\b/.test(command)) return "Checking code style";
      if (/\b(?:node\s+--test|(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?test\b)/.test(command)) return "Running the project tests";
      if (/\b(?:next\s+build|(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?build\b)/.test(command)) return "Compiling the project";
      if (/\b(?:tsc|typecheck)\b/.test(command)) return "Checking types";
      if (/\b(?:http\.server|(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?(?:dev|start)\b)/.test(command)) return "Starting the project locally";
      return;
    }
  }
}
