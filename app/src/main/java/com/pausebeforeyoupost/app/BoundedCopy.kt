package com.pausebeforeyoupost.app

import java.io.InputStream
import java.io.OutputStream

/**
 * Copies an unknown-length content stream without ever writing more than [maxBytes].
 * Returns the exact number of bytes copied.
 */
internal fun copyBounded(input: InputStream, output: OutputStream, maxBytes: Long): Long {
    require(maxBytes > 0L) { "Maximum size must be positive." }
    val buffer = ByteArray(64 * 1024)
    var total = 0L
    while (true) {
        val count = input.read(buffer)
        if (count < 0) break
        if (count == 0) continue
        if (total + count.toLong() > maxBytes) {
            throw IllegalArgumentException("Evidence file exceeds the 100 MB limit.")
        }
        output.write(buffer, 0, count)
        total += count.toLong()
    }
    return total
}
