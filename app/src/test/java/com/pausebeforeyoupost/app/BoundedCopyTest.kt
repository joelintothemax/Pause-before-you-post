package com.pausebeforeyoupost.app

import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class BoundedCopyTest {
    @Test
    fun copiesUnknownLengthStreamWithinLimit() {
        val bytes = ByteArray(128 * 1024) { (it % 251).toByte() }
        val output = ByteArrayOutputStream()

        val copied = copyBounded(ByteArrayInputStream(bytes), output, bytes.size.toLong())

        assertEquals(bytes.size.toLong(), copied)
        assertEquals(bytes.toList(), output.toByteArray().toList())
    }

    @Test
    fun rejectsStreamThatExceedsLimitWithoutWritingOverflow() {
        val output = ByteArrayOutputStream()
        val input = ByteArrayInputStream(ByteArray(1025) { 7 })

        assertThrows(IllegalArgumentException::class.java) {
            copyBounded(input, output, 1024)
        }
        assertTrue(output.size() <= 1024)
    }

    @Test
    fun returnsZeroForEmptyStream() {
        assertEquals(0L, copyBounded(ByteArrayInputStream(byteArrayOf()), ByteArrayOutputStream(), 1024))
    }
}
