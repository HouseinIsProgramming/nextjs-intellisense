import * as vscode from "vscode";
import * as path from "path";
import * as fs from "fs";

interface NextJsVersion {
  major: number;
  minor: number;
  full: string;
}

function getNextJsVersion(workspaceRoot: string): NextJsVersion | null {
  try {
    const packageJsonPath = path.join(workspaceRoot, "package.json");
    if (!fs.existsSync(packageJsonPath)) {
      return null;
    }

    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
    const nextVersion =
      packageJson.dependencies?.next || packageJson.devDependencies?.next;

    if (!nextVersion) {
      return null;
    }

    const versionMatch = nextVersion.match(/(\d+)\.(\d+)/);
    if (versionMatch) {
      return {
        major: parseInt(versionMatch[1], 10),
        minor: parseInt(versionMatch[2], 10),
        full: nextVersion,
      };
    }
  } catch (error) {
    console.error("Error reading Next.js version:", error);
  }
  return null;
}

export function activate(context: vscode.ExtensionContext) {
  console.log("Next.js Config Discovery extension is now active!");

  const nextjsProvider = vscode.languages.registerCompletionItemProvider(
    ["typescript", "typescriptreact", "javascript", "javascriptreact"],
    {
      provideCompletionItems(document, position) {
        const fileName = document.fileName;
        const isRouteFile = /\/(page|layout|route|template|loading|error|not-found|default)\.(tsx?|jsx?)$/.test(fileName);
        const isInAppDir = fileName.includes('/app/');

        if (!isRouteFile || !isInAppDir) {
          return undefined;
        }

        const linePrefix = document
          .lineAt(position)
          .text.substr(0, position.character);

        const workspaceRoot =
          vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        const nextVersion = workspaceRoot
          ? getNextJsVersion(workspaceRoot)
          : null;
        const isNext16Plus = nextVersion && nextVersion.major >= 16;
        const isNext15Plus = nextVersion && nextVersion.major >= 15;

        if (
          linePrefix.match(/export\s+const\s+$/) &&
          !linePrefix.includes("=")
        ) {
          const items = [
            {
              label: "dynamic",
              detail:
                "Controls rendering strategy (auto, force-dynamic, force-static, error)",
              insertText: "dynamic = ",
              kind: vscode.CompletionItemKind.Property,
            },
            {
              label: "fetchCache",
              detail: "Data caching strategies for fetch requests",
              insertText: "fetchCache = ",
              kind: vscode.CompletionItemKind.Property,
            },
            {
              label: "runtime",
              detail: "Runtime environment (nodejs, edge)",
              insertText: "runtime = ",
              kind: vscode.CompletionItemKind.Property,
            },
            {
              label: "preferredRegion",
              detail: "Deployment region preferences (auto, global, home)",
              insertText: "preferredRegion = ",
              kind: vscode.CompletionItemKind.Property,
            },
            {
              label: "dynamicParams",
              detail: "Controls dynamic parameter handling (boolean)",
              insertText: "dynamicParams = ",
              kind: vscode.CompletionItemKind.Property,
            },
            {
              label: "revalidate",
              detail: "Cache revalidation interval in seconds or false",
              insertText: "revalidate = ",
              kind: vscode.CompletionItemKind.Property,
            },
            {
              label: "maxDuration",
              detail: "Maximum execution time in seconds",
              insertText: "maxDuration = ",
              kind: vscode.CompletionItemKind.Property,
            },
          ];

          if (!isNext16Plus) {
            items.push({
              label: "experimental_ppr",
              detail:
                "Enables Partial Prerendering (boolean) - Deprecated in Next.js 16",
              insertText: "experimental_ppr = ",
              kind: vscode.CompletionItemKind.Property,
            });
          }

          return items.map((item) => {
            const completionItem = new vscode.CompletionItem(
              item.label,
              item.kind
            );
            completionItem.detail = item.detail;
            completionItem.insertText = item.insertText;
            return completionItem;
          });
        }

        if (linePrefix.match(/export\s+const\s+dynamic\s*=\s*/)) {
          const items = [
            {
              label: "auto",
              detail: isNext16Plus
                ? '(default) Cache as much as possible. Note: Deprecated when using cacheComponents in Next.js 16+. Consider migrating to "use cache" directive.'
                : "(default) Cache as much as possible without preventing components from opting into dynamic behavior.",
              insertText: "auto",
              deprecated: false,
            },
            {
              label: "force-dynamic",
              detail: isNext16Plus
                ? 'Forces dynamic rendering on every request. Deprecated when cacheComponents is enabled. Migrate to "use cache" with cacheLife for finer control.'
                : "Forces dynamic rendering on every request. Equivalent to setting all fetch requests to no-store and revalidate: 0.",
              insertText: "force-dynamic",
              deprecated: false,
            },
            {
              label: "force-static",
              detail:
                "Forces static rendering by making cookies(), headers(), and useSearchParams() return empty values. Can be combined with revalidate for ISR.",
              insertText: "force-static",
              deprecated: false,
            },
            {
              label: "error",
              detail:
                "Forces static rendering but throws an error if dynamic APIs or uncached data are used. Equivalent to getStaticProps() behavior.",
              insertText: "error",
              deprecated: false,
            },
          ];

          return items.map((item) => {
            const completionItem = new vscode.CompletionItem(
              item.label,
              vscode.CompletionItemKind.Value
            );
            completionItem.detail = item.detail;
            completionItem.insertText = item.insertText;
            if (item.deprecated) {
              completionItem.tags = [vscode.CompletionItemTag.Deprecated];
            }
            return completionItem;
          });
        }

        if (linePrefix.match(/export\s+const\s+fetchCache\s*=\s*/)) {
          const items = [
            {
              label: "auto",
              detail:
                "(default) Cache fetch requests before Dynamic APIs are used, then switch to no-store after.",
              insertText: "auto",
            },
            {
              label: "default-cache",
              detail:
                "Sets default cache option to force-cache for all fetch requests. Individual requests can still override.",
              insertText: "default-cache",
            },
            {
              label: "only-cache",
              detail:
                "Ensures all fetch requests use caching by setting default to force-cache and throwing errors if any request uses no-store.",
              insertText: "only-cache",
            },
            {
              label: "force-cache",
              detail:
                "Forces all fetch requests to use force-cache, overriding individual cache settings.",
              insertText: "force-cache",
            },
            {
              label: "force-no-store",
              detail:
                "Forces all fetch requests to use no-store, overriding individual cache settings.",
              insertText: "force-no-store",
            },
            {
              label: "default-no-store",
              detail:
                "Sets default cache option to no-store for all fetch requests. Individual requests can still opt into caching.",
              insertText: "default-no-store",
            },
            {
              label: "only-no-store",
              detail:
                "Ensures all fetch requests opt out of caching by setting default to no-store and throwing errors if any request uses force-cache.",
              insertText: "only-no-store",
            },
          ];

          return items.map((item) => {
            const completionItem = new vscode.CompletionItem(
              item.label,
              vscode.CompletionItemKind.Value
            );
            completionItem.detail = item.detail;
            completionItem.insertText = item.insertText;
            return completionItem;
          });
        }

        if (linePrefix.match(/export\s+const\s+runtime\s*=\s*/)) {
          const items = [
            {
              label: "nodejs",
              detail:
                "(default) Uses the full Node.js runtime with access to all Node.js APIs. Best for complex server-side logic.",
              insertText: "nodejs",
              deprecated: false,
            },
            {
              label: "edge",
              detail:
                "Uses the lightweight Edge Runtime with faster cold starts and lower memory usage. Limited to Web APIs only.",
              insertText: "edge",
              deprecated: false,
            },
            {
              label: "experimental-edge",
              detail:
                'DEPRECATED: Use "edge" instead. Removed in Next.js 15.0.0+.',
              insertText: "experimental-edge",
              deprecated: true,
            },
          ];

          return items
            .filter((item) => {
              if (isNext15Plus && item.deprecated) {
                return false;
              }
              return true;
            })
            .map((item) => {
              const completionItem = new vscode.CompletionItem(
                item.label,
                vscode.CompletionItemKind.Value
              );
              completionItem.detail = item.detail;
              completionItem.insertText = item.insertText;
              if (item.deprecated) {
                completionItem.tags = [vscode.CompletionItemTag.Deprecated];
              }
              return completionItem;
            });
        }

        if (linePrefix.match(/export\s+const\s+preferredRegion\s*=\s*/)) {
          const items = [
            {
              label: "auto",
              detail:
                "(default) Automatically selects optimal regions based on deployment platform.",
              insertText: "auto",
            },
            {
              label: "global",
              detail:
                "Deploys to all available regions globally. Use for lowest latency worldwide.",
              insertText: "global",
            },
            {
              label: "home",
              detail:
                "Deploys only to your home region. Use for region-specific compliance requirements.",
              insertText: "home",
            },
          ];

          return items.map((item) => {
            const completionItem = new vscode.CompletionItem(
              item.label,
              vscode.CompletionItemKind.Value
            );
            completionItem.detail = item.detail;
            completionItem.insertText = item.insertText;
            return completionItem;
          });
        }

        if (
          linePrefix.match(
            /export\s+const\s+(dynamicParams|experimental_ppr)\s*=\s*/
          )
        ) {
          const isDynamicParams = linePrefix.includes("dynamicParams");
          const isPPR = linePrefix.includes("experimental_ppr");

          if (isPPR && isNext16Plus) {
            const items = [
              {
                label: "true",
                detail:
                  "DEPRECATED in Next.js 16: Use cacheComponents: true in next.config.js instead for Partial Prerendering.",
                insertText: "true",
              },
              {
                label: "false",
                detail:
                  "DEPRECATED in Next.js 16: Use cacheComponents configuration in next.config.js instead.",
                insertText: "false",
              },
            ];

            return items.map((item) => {
              const completionItem = new vscode.CompletionItem(
                item.label,
                vscode.CompletionItemKind.Value
              );
              completionItem.detail = item.detail;
              completionItem.insertText = item.insertText;
              completionItem.tags = [vscode.CompletionItemTag.Deprecated];
              return completionItem;
            });
          }

          const items = [
            {
              label: "true",
              detail: isDynamicParams
                ? "(default) Dynamic segments not in generateStaticParams are generated on-demand using Streaming Server Rendering."
                : "Enables Partial Prerendering (PPR) for this route. Combines static and dynamic rendering. Requires experimental.ppr config.",
              insertText: "true",
            },
            {
              label: "false",
              detail: isDynamicParams
                ? "Dynamic segments not in generateStaticParams return 404. Use for strict control over accessible routes."
                : "Disables Partial Prerendering (PPR) for this route.",
              insertText: "false",
            },
          ];

          return items.map((item) => {
            const completionItem = new vscode.CompletionItem(
              item.label,
              vscode.CompletionItemKind.Value
            );
            completionItem.detail = item.detail;
            completionItem.insertText = item.insertText;
            return completionItem;
          });
        }

        if (linePrefix.match(/export\s+const\s+revalidate\s*=\s*/)) {
          const items = [
            {
              label: "false",
              detail:
                "(default) Cache indefinitely until manually revalidated. Individual fetch requests can still override.",
              insertText: "false",
            },
            {
              label: "0",
              detail:
                "Always dynamically render even without Dynamic APIs. Changes default fetch cache to no-store.",
              insertText: "0",
            },
            {
              label: "60",
              detail:
                "Revalidate every 60 seconds. Individual fetch requests can use lower values to increase frequency.",
              insertText: "60",
            },
            {
              label: "3600",
              detail:
                "Revalidate every hour (3600 seconds). Good for content that updates daily but benefits from caching.",
              insertText: "3600",
            },
          ];

          return items.map((item) => {
            const completionItem = new vscode.CompletionItem(
              item.label,
              vscode.CompletionItemKind.Value
            );
            completionItem.detail = item.detail;
            completionItem.insertText = item.insertText;
            return completionItem;
          });
        }

        if (linePrefix.match(/export\s+const\s+maxDuration\s*=\s*/)) {
          const items = [
            {
              label: "5",
              detail:
                "5 seconds maximum execution time. Good for simple API routes. Compatible with most deployment platforms.",
              insertText: "5",
            },
            {
              label: "10",
              detail:
                "10 seconds maximum execution time. Suitable for moderate data processing and external API calls.",
              insertText: "10",
            },
            {
              label: "30",
              detail:
                "30 seconds maximum execution time. Use for complex data processing. May require higher-tier deployment plans.",
              insertText: "30",
            },
            {
              label: "60",
              detail:
                "60 seconds maximum execution time. For heavy operations like report generation. Requires Next.js 13.4.10+ and Pro plan.",
              insertText: "60",
            },
          ];

          return items.map((item) => {
            const completionItem = new vscode.CompletionItem(
              item.label,
              vscode.CompletionItemKind.Value
            );
            completionItem.detail = item.detail;
            completionItem.insertText = item.insertText;
            return completionItem;
          });
        }

        return undefined;
      },
    },
    ' ',
    '=',
    '"',
    "'"
  );

  const directivesProvider = vscode.languages.registerCompletionItemProvider(
    ["typescript", "typescriptreact", "javascript", "javascriptreact"],
    {
      provideCompletionItems(document, position) {
        const fileName = document.fileName;
        const isInAppDir = fileName.includes('/app/');

        if (!isInAppDir) {
          return undefined;
        }

        console.log(`---------------position.line===${position.line}`)
        if (position.line !== 0) {
          return undefined;
        }

        const lineText = document.lineAt(position).text;
        const charBeforeCursor = lineText.charAt(position.character - 1);

        console.log(`------------${charBeforeCursor}`)
        if (charBeforeCursor !== '"' && charBeforeCursor !== "'") {
          return undefined;
        }

        console.log("doing the trim thing")
        console.log(lineText.trim().length)
        if (lineText.trim().length > 2) {
          return undefined;
        }
        console.log("done with the trim thing")

        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        const nextVersion = workspaceRoot ? getNextJsVersion(workspaceRoot) : null;
        const isNext16Plus = nextVersion && nextVersion.major >= 16;
        const isNext15Plus = nextVersion && nextVersion.major >= 15;

        const directives = [
          {
            label: '"use client"',
            detail: 'Client Component - Renders on the client side with access to browser APIs',
            insertText: 'use client',
          },
          {
            label: '"use server"',
            detail: 'Server Actions - Execute code on the server (Next.js 13.4+)',
            insertText: 'use server',
          },
        ];

        if (isNext15Plus) {
          directives.push({
            label: '"use cache"',
            detail: 'Cache directive - Cache data in your Next.js application (Next.js 15+)',
            insertText: 'use cache',
          });
        }

        if (isNext16Plus) {
          directives.push(
            {
              label: '"use cache: private"',
              detail: 'Private cache - Runtime prefetching of personalized content (Next.js 16+)',
              insertText: 'use cache: private',
            },
            {
              label: '"use cache: remote"',
              detail: 'Remote cache - Enable caching in dynamic contexts (Next.js 16+)',
              insertText: 'use cache: remote',
            }
          );
        }

        return directives.map(directive => {
          const item = new vscode.CompletionItem(
            directive.label,
            vscode.CompletionItemKind.Keyword
          );
          item.detail = directive.detail;
          item.insertText = directive.insertText;
          item.sortText = '0' + directive.label;
          return item;
        });
      },
    },
    '"',
    "'"
  );

  context.subscriptions.push(nextjsProvider, directivesProvider);
}

export function deactivate() {
  console.log("Next.js Config Discovery extension deactivated");
}
