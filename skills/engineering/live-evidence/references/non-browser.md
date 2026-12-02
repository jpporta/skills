# Evidence for changes with no UI

A CLI, a background job, a lambda or a library gets the same before/after method, recorded as a **terminal video**.

1. Write a validator script (`.evidence/<change>/validate.cjs`) that runs the real entry point (the deployed handler export, the CLI binary, or the job's main) once per scenario. Each scenario prints a clear `PASS`/`FAIL` line with what decided it, and the script writes `out/<variant>/<scenario>/result.json` in the shape `run-kit.cjs` uses (`title`, `verdict`, `pass`, `checks`).
2. Build the code under test from each side: the branch for after, and a temporary `git worktree add --detach <base>` for before (remove it after the run).
3. Point external dependencies at local fakes on `127.0.0.1` through env (`AWS_ENDPOINT_URL`, `SENTRY_DSN`, `OTEL_EXPORTER_OTLP_ENDPOINT`, …), with fake credentials. Use a preload guard (`node --require guard.cjs`) that throws on any socket or DNS lookup outside loopback, and fail the scenario when it fires. Unset cloud profiles (`AWS_PROFILE`, `AWS_REGION`) in the child's env.
4. When the change is about data leaking (PII/PHI, secrets), plant unique markers in the inputs. Then assert that none appears in stdout/stderr, error reports, telemetry or writes. Add a positive control that shows the markers did reach the place they should.
5. Record: `node .evidence/kit/record-terminal.cjs <out-dir> "<banner>" -- <command…>`. It serves the command through `ttyd` on loopback, records it with Playwright, and writes `terminal.webm` and `terminal-final.png`. `EVIDENCE_PACE_MS` in your validator can pause between scenarios so the text can be read.
6. Wrap it in one entry point (`validate.sh`) whose exit code is 0 only when every after expectation holds, so it can double as a merge gate.

`assemble.sh` and `report.cjs` treat the terminal videos like browser ones.
