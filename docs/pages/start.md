# Get started

Use Blood's in-memory HTTP stub to return a catalog response. The test checks the status, a single `Content-Type` field, and the entire JSON document without contacting a server.

## Install as a test dependency

Use [Blood 0.0.27](https://github.com/anomalyco/blood/releases/tag/v0.0.27), Git, and a native compiler supported by Blood. Git needs access to the public package repositories on the first run.

In a new directory, run `git init` and save this file as `package.blood`. If you already have a package, merge the dependencies and grants by name.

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

## Test a response

Save `client_tests.blood` beside the manifest or in your configured `src` directory. Change `namespace examples` if your package has a different name.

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

Run these commands in the application root.

```sh
blood pkg lock
blood check --frozen
blood test --engine native --frozen
```

The test passes because header names ignore ASCII case and the JSON comparison ignores object member order. Change the expected count to `2` to see a `.JsonMismatch` at depth 1. Change it back before committing your test, `package.blood`, and `package.lock`.

The fixtures run in memory. Once the dependencies are cached, rerun the tests with `blood test --engine native --frozen --offline`.

The [official HTTP package](https://github.com/anomalyco/blood/blob/v0.0.27/pkg/http/README.md) warns that its TLS and cryptography are pre-alpha and unaudited. Don't use them in production.

The [assertion guide](guide.md) explains repeated fields, partial JSON comparisons, and binary fixtures. See the [API reference](api.md) for each error variant.

## Run all examples

You can run the [example project](https://github.com/mstuart/blood-http-assert/tree/main/examples) with its own `package.blood`. Extract the example ZIP into an empty directory and run these commands there. Git needs access to GitHub for the first install.

<!-- examples -->

```sh
git init -q
blood pkg lock
blood check --frozen
blood test --engine native --frozen
```

Expect `passed=6` and `failed=0`. Once the dependencies are cached, rerun the tests with `blood test --engine native --frozen --offline`.

## Verify your checkout

To test a local change to the assertion library, extract the source archive and run these commands from its root.

<!-- download -->

```sh
blood pkg fetch
blood check --frozen
blood test --engine native --frozen
bash scripts/check-examples.sh
```

The script uses a fresh package cache and runs the examples against a snapshot of the working source.
