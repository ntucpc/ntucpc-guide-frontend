/* eslint-disable @typescript-eslint/no-explicit-any */
/** Match a sticky regex at the given index */
function matchAt(
    regex: RegExp,
    content: string,
    index: number
): string | undefined {
    regex.lastIndex = index
    return regex.exec(content)?.[0]
}

/**
 * Match a whole fenced code block whose opening line starts at the given index.
 * Like in CommonMark, an unclosed block lasts until the end of the document.
 */
function matchFencedCode(content: string, index: number): string | undefined {
    if (index > 0 && content[index - 1] !== "\n") return undefined
    // The fence may be indented or inside block quotes and list items
    const opening =
        /(?:[ \t]|>|[-*+][ \t]|\d+[.)][ \t])*(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})[^\n]*/y
    opening.lastIndex = index
    const match = opening.exec(content)
    if (!match) return undefined

    const fence = match[1]
    const closing = new RegExp(
        `^[ \\t>]*${fence[0]}{${fence.length},}[ \\t\\r]*$`,
        "gm"
    )
    closing.lastIndex = opening.lastIndex
    const end = closing.exec(content) ? closing.lastIndex : content.length
    return content.substring(index, end)
}

/**
 * Match an inline code span starting at the given index: it is closed by
 * a backtick run of the same length in the same paragraph.
 */
function matchInlineCode(content: string, index: number): string | undefined {
    if (content[index] !== "`") return undefined
    const run = matchAt(/`+/y, content, index)!
    const span = matchAt(
        /(`+)(?!`)(?:(?!\n[ \t]*\r?\n)[\s\S])*?(?<!`)\1(?!`)/y,
        content,
        index
    )
    // Without a closing run, the backticks are plain text
    return span ?? run
}

/**
 * Preprocess raw MDX source before handing it to the MDX parser:
 * strip HTML comments (MDX does not support them) and escape math mode.
 * Fenced code blocks and inline code are kept as they are.
 */
export function preprocessMdx(content: string) {
    enum math {
        none,
        inline,
        display,
    }
    let result = ""
    let mathMode = math.none

    const toggleDisplayMode = () => {
        if (mathMode == math.display) mathMode = math.none
        else if (mathMode == math.none) mathMode = math.display
        else
            throw Error(
                "Display math mode should not lie inside inline math mode."
            )
    }
    const toggleInlineMode = () => {
        if (mathMode == math.inline) mathMode = math.none
        else if (mathMode == math.none) mathMode = math.inline
    }

    for (let i = 0; i < content.length; ) {
        // Inline code only counts outside math mode, as a backtick is a quote in LaTeX
        const code =
            matchFencedCode(content, i) ??
            (mathMode == math.none ? matchInlineCode(content, i) : undefined)
        if (code !== undefined) {
            result += code
            i += code.length
            continue
        }
        const comment = matchAt(/<!--[\s\S]*?-->/y, content, i)
        if (comment !== undefined) {
            i += comment.length
            continue
        }

        switch (content[i]) {
            case "$":
                if (content.substring(i, i + 2) == "$$") {
                    toggleDisplayMode()
                    i += 2
                    result += "$$"
                } else {
                    toggleInlineMode()
                    i += 1
                    result += "$"
                }
                break

            case "\\":
                if (mathMode != math.none) {
                    if (content.substring(i, i + 3) == "\\\\]") {
                        toggleDisplayMode()
                        result += content.substring(i, i + 3)
                        i += 3
                    } else {
                        result += "\\\\"
                        i += 1
                    }
                } else {
                    if (content.substring(i, i + 3) == "\\\\[") {
                        toggleDisplayMode()
                        result += content.substring(i, i + 3)
                        i += 3
                    } else {
                        result += content.substring(i, i + 2)
                        i += 2
                    }
                }
                break

            case "<":
            case ">":
            case "}":
            case "{":
            case "_":
                if (mathMode != math.none) result += "\\" + content[i]
                else result += content[i]
                i += 1
                break

            default:
                result += content[i]
                i += 1
        }
    }
    return result
}

/**
 * Returns directive label if it exists for a given node.
 * Also remove that label node.
 */
export function parseDirectiveLabel(node: any) {
    if (node.children.length == 0) return
    const firstChild = node.children[0]
    if (
        firstChild.data === undefined ||
        firstChild.data.directiveLabel !== true
    )
        return
    const directiveLabel = firstChild.children[0].value

    return directiveLabel
}

export function removeDirectiveLabel(node: any) {
    if (parseDirectiveLabel(node) !== undefined)
        node.children = node.children.slice(1)
}

export function getAttribute(node: any, key: string): string | undefined {
    let found = undefined
    node.attributes.forEach((attribute: any) => {
        if (attribute.name === key) {
            found = attribute.value
            return
        }
    })
    return found
}

export function pushAttribute(
    attribute: Array<any>,
    name: string,
    value: string
) {
    attribute.push({
        type: "mdxJsxAttribute",
        name: `${name}`,
        value: `${value}`,
    })
}

export function setAttribute(node: any, attributes: { [key: string]: string }) {
    const attribute = (node.attributes = Array<any>())
    Object.keys(attributes).forEach((key) => {
        pushAttribute(attribute, key, attributes[key])
    })
}
