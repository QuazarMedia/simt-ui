package app.simt.ui.components.instruments

/** The value of a reading as a number, to tell which way it changed. Null without a digit. */
internal fun readingNumber(text: String): Double? {
    var number = 0.0
    var scale = 0.0
    var negative = false
    var seen = false
    for (index in text.indices) {
        val char = text[index]
        val digit = char.digitToIntOrNull()
        when {
            digit != null -> {
                seen = true
                if (scale == 0.0) {
                    number = number * 10 + digit
                } else {
                    number += digit * scale
                    scale /= 10
                }
            }
            !seen && (char == '-' || char == MINUS) -> negative = true
            seen && scale == 0.0 && isDecimalSeparator(text, index) -> scale = 0.1
        }
    }
    if (!seen) return null
    return if (negative) -number else number
}

/** A comma or point that repeats or has exactly three digits after it groups thousands. */
private fun isDecimalSeparator(
    text: String,
    index: Int,
): Boolean {
    val char = text[index]
    if (char == ARABIC_DECIMAL) return true
    if (char != '.' && char != ',') return false
    var digits = 0
    while (index + 1 + digits < text.length && text[index + 1 + digits].isDigit()) digits++
    return digits != 3 && text.indexOf(char) == text.lastIndexOf(char)
}

/** 1 when the reading went up, -1 when it went down or cannot be told. */
internal fun rollDirection(
    from: String,
    to: String,
): Int {
    val before = readingNumber(from) ?: return -1
    val after = readingNumber(to) ?: return -1
    return if (after > before) 1 else -1
}

/**
 * The index in [from] that the character at [index] of [to] replaces, counted from the right, or -1.
 */
internal fun replacedIndex(
    from: String,
    to: String,
    index: Int,
): Int {
    val replaced = index + from.length - to.length
    return if (replaced >= 0) replaced else -1
}

private const val MINUS = '\u2212'
private const val ARABIC_DECIMAL = '\u066B'
