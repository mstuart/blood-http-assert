# Assertion guide

After [installing the package](start.md), use `?` for conditions that must pass. Use `try` to inspect a specific failure. The checks borrow the same `http.ClientResponse`, so you can make several assertions before passing it to your application code.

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

## Verify each Set-Cookie header in order

Use `header` for a single field. If a server can return several cookies, `header_values` verifies both the count and order. It ignores unrelated fields between cookies and compares each value exactly as stored.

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

An empty value still counts as one occurrence. Check `header_count(res, "Location", 0)?` when a redirect header must be absent. A malformed name fails with `.InvalidHeaderName` even when the expected count is zero.

## Check a binary response without decoding it as text

`bytes` accepts zero bytes and arbitrary binary content. The same body can pass a byte check and fail `text`. The invalid byte here is `255` at offset 1.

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

For valid UTF-8, `text` preserves case, line endings, and trailing spaces. If two files look alike but differ at the end, check for an extra newline.

## Compare JSON

Pass JSON text as the expectation, including quotes around JSON strings. Both checks parse the expected document first with `std.json`, then the response body. They reject duplicate keys anywhere in either document and use the standard parser's nesting limit of 128. Check `Content-Type` separately if your API requires it.

Whitespace between tokens and object member order can differ. Arrays preserve order. Strings compare after decoding escapes. Numbers compare by exact spelling, so `1` and `1.0` differ and large IDs retain all their digits.

A path is a slice of literal keys and array indices. An empty slice selects the root. Use zero-based decimal indices with no signs or leading zeros. A missing path differs from a JSON `null`.

## Select one book by index

The cursor can change on each request, so compare only the title of the first book. The outer raw string delimiter in `r#""Dune""#` leaves a complete JSON string, including the quotation marks.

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

An object key such as `a.b` occupies one segment. For an array, `"01"` fails with `.InvalidIndex`, while a valid index outside the array fails with `.MissingPath`. Both report the zero-based segment position. A comparison at the selected title reports depth 3, counting from the response root.

## Diagnose a failure

Check `.Expected` and `.Actual` on JSON parse errors. The assertion parses the expectation first. A malformed expectation can prevent the body from being checked. For valid documents, see the [difference reasons](api.md#difference).

## Inspect the first mismatch without logging the payload

`denied` and `deny` share three bytes. The fourth byte differs, so the error reports `at: 3` and the two lengths.

```blood
namespace examples

test "inspect the first mismatch without logging the payload" {
    let res = http.ClientResponse { status: 403, body: std.bytes.of_str("denied") }
    httpassert.status(res, 403)?
    let result = try httpassert.text(res, "deny")
    assert result is .Err(.Body { at: 3, expected_len: 4, actual_len: 6 })
}
```

The assertion error excludes URLs, header names, values, JSON keys, and response text. Keep credentials out of fixtures, transport errors, and logs as well.
