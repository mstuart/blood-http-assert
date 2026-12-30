# API reference

Use the `httpassert` namespace with Blood 0.0.27. The [guide](guide.md) shows how to combine these calls. The signatures below show public members only.

## Limits

Checks operate on an already buffered `http.ClientResponse`. Bound the response when you read it. The standard JSON parser permits a nesting depth of 128. Duplicate object keys fail. Number spellings and array order must match.

## Functions and methods

### bytes

Require an exact byte match, including embedded NULs.

```text
pub fn bytes(res: http.ClientResponse, expected: [u8]) fails { Error }
```

### header

Require one occurrence of name with exactly the supplied bytes.

```text
pub fn header(res: http.ClientResponse, name: str, expected: [u8]) fails { Error }
```

### header_count

Count entries by ASCII case-insensitive name. Use zero to require absence.

```text
pub fn header_count(res: http.ClientResponse, name: str, expected: u64) fails { Error }
```

### header_values

Require every occurrence in insertion order. Values match byte for byte, without comma splitting or trimming. Other header names do not participate.

```text
pub fn header_values(res: http.ClientResponse, name: str, expected: [str]) fails { Error }
```

### json

Compare a whole JSON document. Ignore object order and whitespace between tokens. Preserve array order, exact numbers, and decoded string contents.

```text
pub fn json(res: http.ClientResponse, expected: str) fails { Error }
```

### json_at

Compare the value at a path of literal keys or decimal array indices. An empty path selects the root. The expected argument is always JSON text.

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

The first structural difference found while comparing JSON.

```text
pub enum Difference {
    Kind
    Value
    Length
    MissingKey
}
```

### Error

Failures carry no response text, URL, header names, values, JSON keys, or expected literals. All offsets and indices start at zero.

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
