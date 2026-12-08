import { describe, expect, it } from "vitest";
import { buildComposeYaml } from "./compose.js";

function serviceBlock(yaml: string, name: string): string {
	const lines = yaml.split("\n");
	const start = lines.indexOf(`  ${name}:`);
	if (start === -1) {
		throw new Error(`Service ${name} not found`);
	}
	const end = lines.findIndex((line, index) => index > start && !line.startsWith("    "));
	return lines.slice(start + 1, end === -1 ? undefined : end).join("\n");
}

function restartPolicy(yaml: string, name: string): string | undefined {
	return serviceBlock(yaml, name).match(/^ {4}restart: (.+)$/m)?.[1];
}

const baseOptions = { postgresMode: "docker" as const, repoRoot: "/repo", port: 1515, version: "1.2.3" };

describe("buildComposeYaml restart policy", () => {
	for (const dev of [false, true]) {
		describe(dev ? "dev build" : "published images", () => {
			const yaml = buildComposeYaml({ ...baseOptions, dev });

			it("brings the long-running services back after a crash, but not after a manual stop", () => {
				expect(restartPolicy(yaml, "postgres")).toBe("unless-stopped");
				expect(restartPolicy(yaml, "web")).toBe("unless-stopped");
				expect(restartPolicy(yaml, "worker")).toBe("unless-stopped");
			});

			it("never restarts the one-shot migration, so a failed migration doesn't loop", () => {
				expect(restartPolicy(yaml, "db-migrate")).toBeUndefined();
			});
		});
	}

	it("restarts web and worker when using an external database", () => {
		const yaml = buildComposeYaml({ ...baseOptions, dev: false, postgresMode: "external" });

		expect(restartPolicy(yaml, "web")).toBe("unless-stopped");
		expect(restartPolicy(yaml, "worker")).toBe("unless-stopped");
	});
});
