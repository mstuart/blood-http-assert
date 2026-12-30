# blood-http-assert

Check a Blood HTTP response in a test. Verify a status, compare repeated headers in order, or select one JSON value without copying an entire response into your expected output.

Every check borrows an `http.ClientResponse` and fails with a typed `httpassert.Error`. The error includes details such as a byte offset or a JSON depth. It omits URLs, header names and values, body contents, JSON keys, and expected strings.

[Get started](docs/pages/start.md) · [Testing guide](docs/pages/guide.md) · [API reference](docs/pages/api.md) · [Examples](examples/)

## Verify the package

Use [Blood 0.0.27](https://github.com/anomalyco/blood/releases/tag/v0.0.27), Git, and a native compiler supported by Blood. Run these commands from the library root. The first fetch needs access to Blood's official packages.

```sh
blood pkg fetch
blood check --frozen
blood lint
blood test --engine native --frozen
bash scripts/check-examples.sh
```

The script runs the examples in a separate application. The tests use in-memory responses and Blood's HTTP stub.

## Install as a test dependency

Use a Git checkout of this package. For a source archive, create a local revision in the extracted directory first.

```sh
git init -b main
git add -- src package.blood package.lock LICENSE
git commit -m "Import blood-http-assert 0.1.0"
```

Create an empty directory for the test application, run `git init`, and save the manifest below as `package.blood`. Replace the file URL with the absolute path to the library checkout and `COMMIT` with the full output of `git rev-parse HEAD` in that checkout. For a shared project, use a Git URL and commit that every build machine can fetch.

```text
Package {
    name: "examples"
    toolchain: "0.0.27"
    caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler]
    deps: [
        Dep { name: "http", source: .Blood, caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
    ]
    test_deps: [
        Dep { name: "httpassert", source: .Git { url: "file:///absolute/path/to/blood-http-assert", rev: "COMMIT" }, caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
    ]
    grants: [
        Grant { via: ["http", "schedule"], source: .Blood, caps: [.Clock] }
        Grant { via: ["http", "tls"], source: .Blood, caps: [.Fs] }
        Grant { via: ["http", "tls.io"], source: .Blood, caps: [.Fs, .Net] }
    ]
}
```

In an existing project, merge the dependencies and grants by name. Keep `httpassert` in `test_deps`. The capabilities and grants come from the [official HTTP package](https://github.com/anomalyco/blood/blob/v0.0.27/pkg/http/package.blood). The assertion functions perform no network I/O. In a workspace, set the toolchain and grants in `workspace.blood`.

## Test a response

Save this [test](examples/client_tests.blood) as `client_tests.blood` next to the example manifest. For an existing package, put the test in its source directory and use its namespace.

```blood
namespace examples

test "check the catalog response" {
    provide { http.Client.Stub(http.ClientStubConfig.empty()) } {
        let headers = http.ClientHeaders.new()
        headers.append("Content-Type", "application/json")?
        http.ClientStubCtrl.add_route(http.StubRoute.ok(
            .Get, .Target { target: "/books" }, 200u16, move headers,
            std.bytes.of_str(r#"{"count":1,"titles":["Dune"]}"#),
        ))
        let res = http.Client.get("https://catalog.test/books")?
        httpassert.status(res, 200)?
        httpassert.header(res, "content-type", "application/json")?
        httpassert.json(res, r#"{"titles":["Dune"],"count":1}"#)?
    }
}
```

Run these commands in the test application and commit `package.blood` and `package.lock` together.

```sh
blood pkg lock
blood test --engine native --frozen
```

The test passes because header names ignore ASCII case and JSON object members can appear in any order. Each `?` propagates the first failed check to the test runner.

## Choose a check

| Function | Requirement |
| --- | --- |
| `status(res, code)` | Exact `u16` status, including error codes |
| `success(res)` | Status from 200 through 299 |
| `header(res, name, value)` | Exactly one occurrence with the given bytes |
| `header_count(res, name, count)` | Exact count, including zero for absence |
| `header_values(res, name, values)` | All occurrences in order, compared against a string slice |
| `bytes(res, expected)` | Exact body bytes |
| `text(res, expected)` | Valid UTF-8 and exact text, including line endings |
| `json(res, expected)` | Whole document matches the expected JSON |
| `json_at(res, path, expected)` | Selected value matches the expected JSON |

[Repeated header checks](examples/headers_tests.blood) preserve commas, spaces, and case in each field value. Use [byte checks](examples/body_tests.blood) for binary bodies. All body checks use the buffered response. Configure a response size limit on your HTTP client before reading untrusted data.

## Compare JSON

Pass JSON text as the expectation, including quotes around JSON strings. Both checks parse the expected document first with `std.json`, then the response body. They reject duplicate keys anywhere in either document and use the standard parser's nesting limit of 128. Check `Content-Type` separately if your API requires it.

Whitespace between tokens and object member order can differ. Arrays preserve order. Strings compare after decoding escapes. Numbers compare by exact spelling, so `1` and `1.0` differ and large IDs retain all their digits.

A [path](examples/path_tests.blood) is a slice of literal keys and array indices. An empty slice selects the root. Use zero-based decimal indices with no signs or leading zeros. A missing path differs from a JSON `null`.

## Diagnose a failure

Use `try` to [inspect a failure](examples/error_tests.blood). Byte offsets, header occurrence indices, and path segments start at zero. JSON depth starts at the document root, including when you use `json_at`. For example, a mismatch at the first element of the root array has depth 1.

The error type limits what the assertion includes in a diagnostic. Transport errors, test names, and application logs can still expose data. Use synthetic credentials and fixtures.

## Build the documentation

Use Node.js 24, npm, and Info-ZIP. From the repository root, run these commands and open [the local site](http://127.0.0.1:4185).

```sh
cd docs
npm ci --ignore-scripts
npm run check
npx playwright install chromium
npm test
npm start
```

## License

[MIT](LICENSE) © 2026 mstuart.
