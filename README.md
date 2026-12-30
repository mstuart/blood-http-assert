# blood-http-assert

[![Blood checks](https://github.com/mstuart/blood-http-assert/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/mstuart/blood-http-assert/actions/workflows/check.yml)

Check the status, headers, and body of a Blood `http.ClientResponse`. Each check borrows the response. A failure reports where the comparison failed without printing the payload or request URL.

[Install](#install-as-a-test-dependency) · [Get started](docs/pages/start.md) · [Assertion guide](docs/pages/guide.md) · [API reference](docs/pages/api.md) · [Examples](#run-all-examples)

```blood
namespace examples

test "check a catalog response" {
    let res = http.ClientResponse {
        status: 200,
        body: std.bytes.of_str(r#"{"count":1,"titles":["Dune"]}"#),
    }
    res.headers.append("Content-Type", "application/json")?
    httpassert.status(res, 200)?
    httpassert.header(res, "content-type", "application/json")?
    httpassert.json(res, r#"{"titles":["Dune"],"count":1}"#)?
}
```

This test passes even though the header name uses different capitalization and the JSON keys appear in a different order. A second `Content-Type` field would fail the header check before the JSON comparison runs.

## Install as a test dependency

Use [Blood 0.0.27](https://github.com/anomalyco/blood/releases/tag/v0.0.27), Git, and a native compiler supported by Blood. In an empty directory, run `git init` and save this [manifest](examples/package.blood) as `package.blood`. For an existing package, merge dependencies and grants by name.

```text
Package {
    name: "examples"
    toolchain: "0.0.27"
    caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler]
    deps: [
        Dep { name: "http", source: .Blood, caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
    ]
    test_deps: [
        Dep { name: "httpassert", source: .Git { url: "https://github.com/mstuart/blood-http-assert.git", rev: "8bb260e3a184aad9dcd880233891b1a7eea24076" }, caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
    ]
    grants: [
        Grant { via: ["http", "schedule"], source: .Blood, caps: [.Clock] }
        Grant { via: ["http", "tls"], source: .Blood, caps: [.Fs] }
        Grant { via: ["http", "tls.io"], source: .Blood, caps: [.Fs, .Net] }
    ]
}
```

Keep `httpassert` in `test_deps` and `http` in `deps`. The [official HTTP package](https://github.com/anomalyco/blood/blob/v0.0.27/pkg/http/package.blood) requires the listed capabilities and grants. The assertion functions perform no network I/O. For a workspace, put `toolchain` and `grants` in `workspace.blood`.

Save the [catalog test](examples/catalog_tests.blood) as `catalog_tests.blood` next to the manifest. If the package sets `src`, use that directory. Change `namespace examples` to match your package, then run these commands from its root.

```sh
blood pkg lock
blood check --frozen
blood test --engine native --frozen
```

The first run fetches packages from GitHub. Commit `package.blood` and `package.lock` together. You can then rerun these in-memory tests with `blood test --engine native --frozen --offline`.

The [official HTTP package](https://github.com/anomalyco/blood/blob/v0.0.27/pkg/http/README.md) warns that its TLS and cryptography are pre-alpha and unaudited. Don't use them in production.

## Test a response

The [client example](examples/client_tests.blood) uses the same checks on a response returned by Blood's HTTP stub. For live calls, set a response size limit on the client before buffering the body. The assertions don't read an open stream.

## Choose a check

| What the API promises | Check |
| --- | --- |
| One exact status, including a 4xx or 5xx | `status(res, code)` |
| Any status from 200 through 299 | `success(res)` |
| Exactly one field with the given bytes | `header(res, name, value)` |
| A field occurs a fixed number of times, including zero | `header_count(res, name, count)` |
| [Repeated fields](examples/headers_tests.blood) in order | `header_values(res, name, values)` |
| An exact [binary payload](examples/body_tests.blood) or exact UTF-8 text | `bytes(res, expected)` or `text(res, expected)` |
| A JSON document or one [selected value](examples/path_tests.blood) | `json(res, expected)` or `json_at(res, path, expected)` |

## Compare JSON

Both checks take JSON text, including the quotes around a JSON string. Use `json_at` when a timestamp or cursor can vary. Supply a slice of literal keys and decimal array indices. An absent key differs from JSON `null`.

Array order and number spelling matter. For example, `1` and `1.0` differ. Both checks reject duplicate object keys anywhere in either document and use the standard JSON parser's depth limit of 128. Check the media type separately.

## Diagnose a failure

Use `?` to propagate the first failure or `try` to [inspect the error](examples/error_tests.blood). `.Body` includes both lengths and the first byte offset that differs. `.JsonMismatch` reports the depth and reason. Use synthetic credentials in fixtures because transport errors and application logs can still expose request details.

## Run all examples

From the repository root, run the [example project](examples/) with its [pinned dependencies](examples/package.blood). The first run needs GitHub access.

```sh
cd examples
blood pkg lock
blood check --frozen
blood test --engine native --frozen
```

Expect `passed=6` and `failed=0`. To test local changes, return to the repository root and run `bash scripts/check-examples.sh`.

## Verify the package

To check local changes, run these commands from the library root.

```sh
blood pkg fetch
blood check --frozen
blood lint
blood test --engine native --frozen
bash scripts/check-examples.sh
```

The script tests a snapshot of the working source with a fresh package cache. It needs Git access to Blood's official packages.

## Build the documentation

Use Node.js 24, npm, and Info-ZIP. Run these commands from the repository root.

```sh
cd docs
npm ci --ignore-scripts
npm run check
npx playwright install chromium
npm test
npm start
```

Open `localhost:4185` in your browser. To use an installed Chromium, set `CHROMIUM_PATH` to its executable and skip the browser installation.

## License

[MIT](LICENSE) © 2026 mstuart.
