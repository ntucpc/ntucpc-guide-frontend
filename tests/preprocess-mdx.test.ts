import assert from "node:assert/strict"
import { test } from "node:test"
import { preprocessMdx } from "../lib/parser/util"

function assertUnchanged(source: string) {
    assert.equal(preprocessMdx(source), source)
}

test("escapes special characters in inline and display math", () => {
    assert.equal(
        preprocessMdx("$a_{1} < \\sum$ and $$\nx_1 > 0\n$$"),
        "$a\\_\\{1\\} \\< \\\\sum$ and $$\nx\\_1 \\> 0\n$$"
    )
})

test("escapes math delimited by \\\\[ and \\\\]", () => {
    assert.equal(preprocessMdx("\\\\[ a_1 \\\\] b_1"), "\\\\[ a\\_1 \\\\] b_1")
})

test("keeps text outside math", () => {
    assertUnchanged('a_b <figure src="a.png"/> {1} \\$5')
    assertUnchanged("ends with a backslash \\")
})

test("strips HTML comments, including the math and code in them", () => {
    assert.equal(preprocessMdx("a<!-- $ -->b {1}"), "ab {1}")
    assert.equal(preprocessMdx("a\n<!--\n```\n$\n```\n-->\n{1}"), "a\n\n{1}")
})

test("a dollar sign in a code block does not start math mode", () => {
    assertUnchanged('```bash\necho $HOME\n```\n\n<figure src="a.png"/> {1}\n')
})

test("keeps code blocks as they are", () => {
    assertUnchanged("```cpp\nint a_1[] = {1}; // $x_1$ <!-- x -->\n```\n")
    assertUnchanged("~~~\n```\n$\n~~~\n{1}")
    assertUnchanged("````\n```\n$\n```\n$ $\n$\n````\n{1}")
    assertUnchanged("```\n$ {1}")
})

test("recognizes code blocks in lists, block quotes and with CRLF", () => {
    assertUnchanged("1. a\n\n    ```\n    $\n    ```\n\n{1}")
    assertUnchanged("- ```\n  $\n  ```\n\n{1}")
    assertUnchanged("> ```\n> $\n> ```\n\n{1}")
    assertUnchanged("```\r\n$\r\n```\r\n{1}")
})

test("escapes math after a code block", () => {
    assert.equal(preprocessMdx("```\n$\n```\n$a_1$"), "```\n$\n```\n$a\\_1$")
})

test("keeps inline code as it is", () => {
    assertUnchanged("`$` and {1}")
    assertUnchanged("``a ` $ <!-- x -->`` and {1}")
    assertUnchanged("```a $``` and {1}")
})

test("treats unmatched backticks as text", () => {
    assert.equal(preprocessMdx("a ` b\n\n$x_1$ `"), "a ` b\n\n$x\\_1$ `")
    assert.equal(preprocessMdx("`` a ` $x_1$"), "`` a ` $x\\_1$")
})

test("a backtick in math does not start inline code", () => {
    assert.equal(preprocessMdx("$`a_1$ `b`"), "$`a\\_1$ `b`")
})
