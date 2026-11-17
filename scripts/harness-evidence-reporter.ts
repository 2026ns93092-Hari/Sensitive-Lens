import type { Reporter, TestModule, TestRunEndReason } from "vitest/node";

export default class EvidenceReporter implements Reporter {
  onTestRunEnd(
    modules: ReadonlyArray<TestModule>,
    errors: ReadonlyArray<unknown>,
    reason: TestRunEndReason,
  ): void {
    const tests = modules.flatMap((module) =>
      Array.from(module.children.allTests(), (test) => {
        const result = test.result();
        return {
          name: test.fullName,
          state: result.state,
          messages: result.errors?.map((error) => error.message) ?? [],
        };
      }),
    );
    process.stdout.write(
      JSON.stringify({
        reason,
        moduleCount: modules.length,
        moduleStates: modules.map((module) => module.state()),
        unhandledCount: errors.length,
        tests,
      }),
    );
  }
}
