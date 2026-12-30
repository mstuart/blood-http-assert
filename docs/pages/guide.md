# Assertion guide

Check repeated response fields, match a JSON subtree and diagnose failed assertions.

Run `bash scripts/check-examples.sh` in the library root to try each example in a separate consumer package. Start with the [installation instructions](start.md).

## Choose a check

| Function                           | Requirement                                               |
| ---------------------------------- | --------------------------------------------------------- |
| `status(res, code)`                | Exact `u16` status, including error codes                 |
| `success(res)`                     | Status from 200 through 299                               |
| `header(res, name, value)`         | Exactly one occurrence with the given bytes               |
| `header_count(res, name, count)`   | Exact count, including zero for absence                   |
| `header_values(res, name, values)` | All occurrences in order, compared against a string slice |
| `bytes(res, expected)`             | Exact body bytes                                          |
| `text(res, expected)`              | Valid UTF-8 and exact text, including line endings        |
| `json(res, expected)`              | Whole document matches the expected JSON                  |
| `json_at(res, path, expected)`     | Selected value matches the expected JSON                  |

Repeated header checks preserve commas, spaces, and case in each field value. Use byte checks for binary bodies. All body checks use the buffered response. Configure a response size limit on your HTTP client before reading untrusted data.

## Compare JSON

Pass JSON text as the expectation, including quotes around JSON strings. Both checks parse the expected document first with `std.json`, then the response body. They reject duplicate keys anywhere in either document and use the standard parser's nesting limit of 128. Check `Content-Type` separately if your API requires it.

Whitespace between tokens and object member order can differ. Arrays preserve order. Strings compare after decoding escapes. Numbers compare by exact spelling, so `1` and `1.0` differ and large IDs retain all their digits.

A path is a slice of literal keys and array indices. An empty slice selects the root. Use zero-based decimal indices with no signs or leading zeros. A missing path differs from a JSON `null`.

## Diagnose a failure

Use `try` to inspect a failure. Byte offsets, header occurrence indices, and path segments start at zero. JSON depth starts at the document root, including when you use `json_at`. For example, a mismatch at the first element of the root array has depth 1.

The error type limits what the assertion includes in a diagnostic. Transport errors, test names, and application logs can still expose data. Use synthetic credentials and fixtures.

## Verify each Set-Cookie header in order

Check repeated fields in order when a combined string would lose information.

```blood
namespace examples

test "verify each Set-Cookie header in order" {
    let res = http.ClientResponse { status: 204 }
    res.headers.append("Set-Cookie", "lang=en; Path=/")?
    res.headers.append("X-Trace", "test")?
    res.headers.append("set-cookie", "theme=dark; Path=/")?
    let cookies: Vec<str> = ["lang=en; Path=/", "theme=dark; Path=/"]
    httpassert.header_values(res, "Set-Cookie", cookies.view_of())?
    httpassert.header_count(res, "Location", 0)?
}
```

## Check a binary response without decoding it as text

Match raw bytes for binary payloads. For text, validate UTF-8 before you compare values.

```blood
namespace examples

test "check a binary response without decoding it as text" {
    let res = http.ClientResponse { status: 200, body: [0, 255, 42] }
    let expected: [u8; 3] = [0, 255, 42]
    httpassert.success(res)?
    httpassert.bytes(res, expected)?
    assert (try httpassert.text(res, "")) is .Err(.InvalidUtf8 { at: 1 })
}
```

## Select one book by index

Select object keys and array positions one segment at a time. Supply the expected value as JSON text.

```blood
namespace examples

test "select one book by index" {
    let res = http.ClientResponse {
        status: 200,
        body: std.bytes.of_str(r#"{"books":[{"title":"Dune"}],"cursor":"abc"}"#),
    }
    let path: Vec<str> = ["books", "0", "title"]
    httpassert.json_at(res, path.view_of(), r#""Dune""#)?
}
```

## Inspect the first mismatch without logging the payload

Use structured error details to locate the mismatch. Keep the fixture and transport logs free of credentials.

```blood
namespace examples

test "inspect the first mismatch without logging the payload" {
    let res = http.ClientResponse { status: 403, body: std.bytes.of_str("denied") }
    httpassert.status(res, 403)?
    let result = try httpassert.text(res, "deny")
    assert result is .Err(.Body { at: 3, expected_len: 4, actual_len: 6 })
}
```

See the [API reference](api.md) for the complete list of declarations.
