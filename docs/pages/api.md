# API reference

Use the `httpassert` namespace with Blood 0.0.27. The [guide](guide.md) shows how to combine these calls. Each check borrows the same buffered response and returns normally on success. Use `?` to propagate an `Error` or `try` to inspect it.

## Limits

Checks operate on an already buffered `http.ClientResponse`. Bound the response when you read it. The standard JSON parser permits a nesting depth of 128. Duplicate object keys fail. Number spellings and array order must match.

## Functions and methods

### bytes

Compare the full body, including embedded NUL bytes. On `.Body`, `at` is the first differing byte or the length of the shorter body when the other has an extra suffix.

```text
pub fn bytes(res: http.ClientResponse, expected: [u8]) fails { Error }
```

### header

Require exactly one occurrence, comparing the name without ASCII case and the value byte for byte. A missing or repeated field fails with `.HeaderCount` before value comparison.

```text
pub fn header(res: http.ClientResponse, name: str, expected: [u8]) fails { Error }
```

### header_count

Require an exact occurrence count. Use zero to require absence. All header checks validate the name first. A malformed name fails with `.InvalidHeaderName`.

```text
pub fn header_count(res: http.ClientResponse, name: str, expected: u64) fails { Error }
```

### header_values

Require every occurrence in insertion order. Values match byte for byte, without comma splitting or trimming. Other header names do not participate. The count must match before comparison starts. `.HeaderValue.index` counts matching entries from zero and `at` is the byte offset in that value.

```text
pub fn header_values(res: http.ClientResponse, name: str, expected: [str]) fails { Error }
```

### json

Compare a whole JSON document. Ignore object order and whitespace between tokens. Preserve array order, exact numbers, and decoded string contents.

```text
pub fn json(res: http.ClientResponse, expected: str) fails { Error }
```

### json_at

Compare the value at a path of literal keys or decimal array indices. An empty path selects the root. Supply the expected value as JSON text. Every array index must fit in `u64` and use ASCII digits with no leading zeros except `0`. A missing member, out-of-range index, or traversal through a scalar fails with `.MissingPath`.

```text
pub fn json_at(res: http.ClientResponse, path: [str], expected: str) fails { Error }
```

### status

Require exactly the expected HTTP status, including for error responses.

```text
pub fn status(res: http.ClientResponse, expected: u16) fails { Error }
```

### success

Require a 2xx response.

```text
pub fn success(res: http.ClientResponse) fails { Error }
```

### text

Validate the entire body as UTF-8 before comparing it without normalization.

```text
pub fn text(res: http.ClientResponse, expected: str) fails { Error }
```

## Types and errors

### Difference

The first difference in the selected value. `.Kind` distinguishes types. `.Value` compares scalars. `.Length` compares collection sizes before the checker looks at their contents. `.MissingKey` means an object with the right number of members lacks an expected name.

```text
pub enum Difference {
    Kind
    Value
    Length
    MissingKey
}
```

### Error

Failures carry no response text, URL, header names, values, JSON keys, or expected literals. All byte offsets, occurrence indices, and path segments start at zero. JSON depth also starts at zero for the document root, even when selecting a subtree. The [guide](guide.md#diagnose-a-failure) explains how to interpret a failed check.

```text
pub enum Error {
    Status { expected: u16, actual: u16 }
    NotSuccessful { actual: u16 }
    InvalidHeaderName
    HeaderCount { expected: u64, actual: u64 }
    HeaderValue { index: u64, at: u64 }
    Body { at: u64, expected_len: u64, actual_len: u64 }
    InvalidUtf8 { at: u64 }
    InvalidJson { side: Side, at: u64 }
    DuplicateKey { side: Side, depth: u64 }
    InvalidIndex { segment: u64 }
    MissingPath { segment: u64 }
    JsonMismatch { depth: u64, reason: Difference }
}
```

### Side

Which JSON document failed to parse or contained duplicate names.

```text
pub enum Side {
    Expected
    Actual
}
```
