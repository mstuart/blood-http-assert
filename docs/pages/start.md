# Get started

Test HTTP responses in Blood with composable checks for status codes, repeated headers and response bodies.

<!-- download -->

## Verify your checkout

Use [Blood 0.0.27](https://github.com/anomalyco/blood/releases/tag/v0.0.27), Git, and a supported C compiler. Extract the source archive and run these commands in the library directory.

```sh
blood pkg fetch
blood check --frozen
blood test --engine native --frozen
bash scripts/check-examples.sh
```

The script uses a temporary application and a fresh package cache. Allow Git access to fetch any dependencies. The examples use local fixtures.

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

Save this test as `client_tests.blood` next to the example manifest. For an existing package, put the test in its source directory and use its namespace.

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

Read the [guide](guide.md) for more examples and the [API reference](api.md) for signatures.
