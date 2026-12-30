export const help = `Usage: tdesign <command> [options]

Commands:
  init                       Configure the source directory and Tailwind CSS
  list                       List available components
  add <name...> | --all      Add components and their dependencies

Options:
  -f, --framework <vue|react>  Select framework (default: detect from package.json)
      --tag <version>          Component version or npm tag
      --source <dir>           Local dist folder with registry.json and source/
  -c, --cwd <dir>              Project root
  -p, --path <dir>             Source directory (default: src/tdesign on first run)
  -o, --overwrite              Replace modified component files
      --dry-run                Preview files and dependencies without writing
      --no-install             Print the package manager command without running it
      --no-telemetry           Skip optional component usage reporting
  -v, --version                Print the CLI version
  -h, --help                   Show help

Telemetry is off unless TDESIGN_CLI_CLS_TOPIC_ID is set. DO_NOT_TRACK=1 disables it.`;
