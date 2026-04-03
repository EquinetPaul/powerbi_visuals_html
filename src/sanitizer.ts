"use strict";

const ALLOWED_TAGS = new Set([
    "div", "p", "h1", "h2", "h3", "h4", "h5", "h6",
    "blockquote", "pre", "code", "ul", "ol", "li",
    "dl", "dt", "dd", "hr", "br",
    "section", "article", "header", "footer", "nav", "aside", "main",
    "figure", "figcaption", "details", "summary",
    "span", "a", "strong", "b", "em", "i", "u", "s", "del", "ins",
    "mark", "small", "sub", "sup", "abbr", "cite", "q", "dfn",
    "time", "var", "samp", "kbd",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td",
    "caption", "colgroup", "col",
    "img",
    "style",
]);

const REMOVE_WITH_CONTENT = new Set([
    "script", "iframe", "object", "embed", "applet",
    "noscript", "meta", "link", "base", "template",
    "frame", "frameset",
]);

const ALLOWED_ATTRIBUTES: Record<string, Set<string>> = {
    "*": new Set(["class", "id", "style", "title", "lang", "dir", "role"]),
    "a": new Set(["href", "target", "rel"]),
    "img": new Set(["src", "alt", "width", "height"]),
    "td": new Set(["colspan", "rowspan", "headers"]),
    "th": new Set(["colspan", "rowspan", "scope", "headers"]),
    "table": new Set(["border", "cellpadding", "cellspacing", "width"]),
    "col": new Set(["span", "width"]),
    "colgroup": new Set(["span"]),
    "ol": new Set(["start", "type", "reversed"]),
    "li": new Set(["value"]),
    "time": new Set(["datetime"]),
    "blockquote": new Set(["cite"]),
    "q": new Set(["cite"]),
};

const DANGEROUS_URL_PATTERN = /^\s*(javascript|vbscript)\s*:/i;

const DANGEROUS_CSS_PATTERNS: RegExp[] = [
    /expression\s*\(/i,
    /javascript\s*:/i,
    /vbscript\s*:/i,
    /-moz-binding/i,
    /behavior\s*:/i,
];

function isSafeUrl(url: string): boolean {
    return !DANGEROUS_URL_PATTERN.test(url.trim());
}

function isSafeCss(css: string): boolean {
    for (const pattern of DANGEROUS_CSS_PATTERNS) {
        if (pattern.test(css)) {
            return false;
        }
    }
    return true;
}

function sanitizeAttributes(el: Element, tagName: string): void {
    const globalAllowed = ALLOWED_ATTRIBUTES["*"];
    const tagAllowed = ALLOWED_ATTRIBUTES[tagName];
    const attrs = Array.from(el.attributes);

    for (const attr of attrs) {
        const name = attr.name.toLowerCase();

        if (name.startsWith("on")) {
            el.removeAttribute(attr.name);
            continue;
        }

        if (name.startsWith("data-") || name.startsWith("aria-")) {
            continue;
        }

        if (!globalAllowed.has(name) && (!tagAllowed || !tagAllowed.has(name))) {
            el.removeAttribute(attr.name);
            continue;
        }

        if ((name === "href" || name === "src") && !isSafeUrl(attr.value)) {
            el.removeAttribute(attr.name);
            continue;
        }

        if (name === "style" && !isSafeCss(attr.value)) {
            el.removeAttribute(attr.name);
        }
    }

    if (tagName === "a") {
        el.setAttribute("rel", "noopener noreferrer");
    }
}

/**
 * Recursively sanitizes a DOM node tree (bottom-up).
 * - Dangerous elements (script, iframe, etc.) are removed with all content.
 * - Unknown/non-allowed elements are unwrapped (children preserved).
 * - Allowed elements have their attributes sanitized.
 */
function processNode(node: Node): void {
    if (node.nodeType === Node.COMMENT_NODE) {
        node.parentNode?.removeChild(node);
        return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
        return;
    }

    const el = node as Element;
    const tagName = el.tagName.toLowerCase();

    const children = Array.from(el.childNodes);
    for (const child of children) {
        processNode(child);
    }

    if (REMOVE_WITH_CONTENT.has(tagName)) {
        el.remove();
        return;
    }

    if (!ALLOWED_TAGS.has(tagName)) {
        const parent = el.parentNode;
        if (parent) {
            while (el.firstChild) {
                parent.insertBefore(el.firstChild, el);
            }
            parent.removeChild(el);
        }
        return;
    }

    if (tagName === "style") {
        const css = el.textContent || "";
        if (!isSafeCss(css)) {
            el.remove();
        }
        return;
    }

    sanitizeAttributes(el, tagName);
}

/**
 * Parses untrusted HTML, strips all JavaScript vectors
 * (scripts, event handlers, dangerous URLs/CSS), and returns safe HTML.
 */
export function sanitizeHTML(dirty: string): string {
    if (!dirty || typeof dirty !== "string") {
        return "";
    }

    if (typeof DOMParser === "undefined") {
        return dirty.replace(/<[^>]*>/g, "");
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(dirty, "text/html");

    const bodyChildren = Array.from(doc.body.childNodes);
    for (const child of bodyChildren) {
        processNode(child);
    }

    return doc.body.innerHTML;
}

/** Strips HTML comments and collapses inter-tag whitespace. */
export function minimizeHTML(html: string): string {
    return html
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/>\s+</g, "><")
        .trim();
}
