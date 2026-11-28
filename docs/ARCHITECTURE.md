# Architecture

Full proposal (with diagram, module list, privacy rules and phases): https://claude.ai/artifact/5KP7fDFYqnXtNZ3YSx5eqt

## In one picture

```
platform/openjarvis (one sidebar: Chat, Finance, Banking, Accounting, Mail + Calendar, Settings)
        |
Jarvis agent (OpenJarvis): one assistant, memory, approvals, Deep Research
        |                         |
  model router               key vault + approvals
  (local by default)
        |
MCP tool servers, one per module:
  modules/finance/mcp   -> AlphaStream backend (port 8001)
  modules/banking/mcp   -> later
  modules/accounting/mcp-> later
  OpenJarvis connectors -> Gmail, Calendar, Drive
```

## Phases

1. Finance tools for Jarvis: AlphaStream's agent tools exposed as an MCP server and registered in OpenJarvis.
2. Finance section in the shell, shell restyled with AlphaStream's design.
3. Banking module.
4. Accounting module and cross-module CFO skills.
